import { Injectable, NotFoundException } from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { type Observable, Subject } from 'rxjs';
import { parseSchema } from '../common/schema.utility.js';
import { FilesService } from '../files/files.service.js';
import { ProjectsConfig } from './projects.config.js';
import { PROJECTS_DIRECTORY } from './projects.model.js';
import type {
  InstructionsProposal,
  InstructionsProposedInput,
  Project,
  ProjectCreateInput,
  ProjectDetail,
  ProjectUpdateInput,
  ProjectsDirectory,
  StoredProject,
} from './projects.model.js';
import { storedProjectsSchema } from './projects.schema.js';
import {
  pinnedFirst,
  projectFolder,
  projectFolderName,
  projectId,
  projectInstructions,
  projectNotesFile,
  takenFolderNames,
  withProposalSettled,
  withSessionMoved,
} from './projects.utility.js';

/**
 * Projects: chats that share instructions, a workspace folder and a file of notes. Hermes has
 * no such grouping, so which chat is in which project is kept here, and what a project shares
 * reaches the assistant as part of each turn's instructions.
 */
@Injectable()
export class ProjectsService {
  private projects: Promise<StoredProject[]> | null = null;

  private readonly changes = new Subject<void>();

  constructor(
    private readonly config: ProjectsConfig,
    private readonly files: FilesService,
  ) {}

  async list(): Promise<Project[]> {
    const storedProjects = await this.read();

    return pinnedFirst(storedProjects).map((storedProject) => this.project(storedProject));
  }

  /** @throws NotFoundException when there is no such project. */
  async get(id: string): Promise<ProjectDetail> {
    const storedProject = await this.stored(id);

    return {
      ...this.project(storedProject),
      notes: (await this.files.readText(projectNotesFile(projectFolderName(storedProject)))) ?? '',
      proposedInstructions: storedProject.proposedInstructions,
    };
  }

  /** Makes a project and its folder, a new one: a name something in the projects folder has is numbered. */
  async create(input: ProjectCreateInput): Promise<ProjectDetail> {
    const storedProjects = await this.read();
    const projectsDirectory = await this.projectsDirectory();
    const id = projectId(input.name, takenFolderNames(storedProjects, projectsDirectory, null));

    await this.files.makeDirectory(projectFolder(id));
    await this.write([
      ...storedProjects,
      {
        id,
        name: input.name,
        instructions: input.instructions ?? '',
        proposedInstructions: null,
        sessionIds: [],
        workSessionIds: [],
        jobIds: [],
        approvesUnasked: false,
        pinned: false,
        replyMode: null,
        createdAt: new Date().toISOString(),
      },
    ]);

    return this.get(id);
  }

  /**
   * Changes a project's name, its instructions, its notes or how its new chats start. The id
   * stays as it was made. A new name renames the folder to match, and a link is left under the
   * folder's old name, so the rename breaks no path the assistant has written down.
   *
   * @throws NotFoundException when there is no such project.
   */
  async update(id: string, input: ProjectUpdateInput): Promise<ProjectDetail> {
    const { notes, declineProposal, ...changes } = input;
    const storedProject = await this.stored(id);
    const storedProjects = await this.read();
    const proposedInstructions = declineProposal ? null : storedProject.proposedInstructions;
    const folder =
      changes.name === undefined
        ? projectFolderName(storedProject)
        : await this.folderRenamed(storedProject, changes.name, storedProjects);

    await this.write(
      storedProjects.map((candidate) =>
        candidate.id === id
          ? withProposalSettled({ ...storedProject, ...changes, folder, proposedInstructions })
          : candidate,
      ),
    );

    if (notes !== undefined) {
      await this.files.writeText(projectNotesFile(folder), notes);
    }

    return this.get(id);
  }

  /**
   * Ends a project and deletes its folder, with everything in it and the links earlier renames
   * left to it. Its chats become ordinary chats, and its tasks and watches carry on outside it.
   *
   * @throws NotFoundException when there is no such project.
   */
  async remove(id: string): Promise<void> {
    const storedProject = await this.stored(id);

    await this.write((await this.read()).filter((candidate) => candidate.id !== id));
    await this.files.removeDirectory(projectFolder(projectFolderName(storedProject)));
  }

  /** @throws NotFoundException when there is no such project. */
  async addSession(id: string, sessionId: string): Promise<void> {
    const storedProject = await this.stored(id);
    const storedProjects = await this.read();

    await this.write(
      storedProjects.map((candidate) =>
        candidate.id === id
          ? { ...storedProject, sessionIds: [...storedProject.sessionIds, sessionId] }
          : candidate,
      ),
    );
  }

  /**
   * Moves a chat into a project, out of whichever held it; null takes it out of every project.
   * From its next message it is told what its new project's chats are told. Its files stay
   * where they were written.
   *
   * @throws NotFoundException when there is no such project.
   */
  async moveSession(sessionId: string, id: string | null): Promise<void> {
    if (id !== null) {
      await this.stored(id);
    }

    await this.write(withSessionMoved(await this.read(), sessionId, id));
  }

  /**
   * Has a session work in a project without being one of its chats: it is told what the
   * project's chats are told, and is neither listed with them nor counted. A flow's run is one.
   *
   * @throws NotFoundException when there is no such project.
   */
  async addWorkSession(id: string, sessionId: string): Promise<void> {
    const storedProject = await this.stored(id);
    const storedProjects = await this.read();

    await this.write(
      storedProjects.map((candidate) =>
        candidate.id === id
          ? { ...storedProject, workSessionIds: [...storedProject.workSessionIds, sessionId] }
          : candidate,
      ),
    );
  }

  /**
   * Keeps new instructions a chat proposes for its project until the person approves them. They
   * replace any it proposed before; until approved, no chat is told them. Says which project
   * they are for, or null for a chat that is in none.
   */
  async proposeInstructions(input: InstructionsProposedInput): Promise<string | null> {
    const id = await this.sessionProject(input.sessionId);

    if (id !== null) {
      await this.write(
        (await this.read()).map((storedProject) =>
          storedProject.id === id
            ? withProposalSettled({ ...storedProject, proposedInstructions: input.instructions })
            : storedProject,
        ),
      );
    }

    return id;
  }

  /** Every project's proposed instructions that wait for the person. */
  async waitingProposals(): Promise<InstructionsProposal[]> {
    return (await this.read()).flatMap(({ id, name, proposedInstructions }) =>
      proposedInstructions === null
        ? []
        : [{ projectId: id, projectName: name, instructions: proposedInstructions }],
    );
  }

  /** Takes a deleted session out of whichever project held it. */
  async forgetSession(sessionId: string): Promise<void> {
    const storedProjects = await this.read();
    const held = storedProjects.some((storedProject) =>
      [...storedProject.sessionIds, ...storedProject.workSessionIds].includes(sessionId),
    );

    if (held) {
      await this.write(
        storedProjects.map((storedProject) => ({
          ...storedProject,
          sessionIds: storedProject.sessionIds.filter((heldId) => heldId !== sessionId),
          workSessionIds: storedProject.workSessionIds.filter((heldId) => heldId !== sessionId),
        })),
      );
    }
  }

  /**
   * Puts a scheduled job in a project, out of whichever held it; null takes it out of every
   * project. From its next run it is told what the project's chats are told, and may use the
   * connected services the project may.
   *
   * @throws NotFoundException when there is no such project.
   */
  async moveJob(jobId: string, id: string | null): Promise<void> {
    if (id !== null) {
      await this.stored(id);
    }

    await this.write(
      (await this.read()).map((storedProject) => {
        const otherJobIds = storedProject.jobIds.filter((heldId) => heldId !== jobId);

        return {
          ...storedProject,
          jobIds: storedProject.id === id ? [...otherJobIds, jobId] : otherJobIds,
        };
      }),
    );
  }

  /**
   * Puts a job the assistant made in a chat into that chat's project, and says which. A job made
   * in a chat that is in no project is left in none.
   */
  async placeJobWithSession(jobId: string, sessionId: string): Promise<string | null> {
    const projectId = await this.sessionProject(sessionId);

    if (projectId !== null) {
      await this.moveJob(jobId, projectId);
    }

    return projectId;
  }

  /** Takes a deleted job out of whichever project held it. */
  async forgetJob(jobId: string): Promise<void> {
    if ((await this.jobProject(jobId)) !== null) {
      await this.moveJob(jobId, null);
    }
  }

  /** The project of every scheduled job that is in one, by job id. */
  async jobProjects(): Promise<Map<string, string>> {
    const storedProjects = await this.read();

    return new Map(
      storedProjects.flatMap((storedProject) =>
        storedProject.jobIds.map((jobId): [string, string] => [jobId, storedProject.id]),
      ),
    );
  }

  /** The project a scheduled job is in; null for a job that is in none. */
  async jobProject(jobId: string): Promise<string | null> {
    return (await this.jobProjects()).get(jobId) ?? null;
  }

  /** The project of every session that is in one, by session id. */
  async sessionProjects(): Promise<Map<string, string>> {
    const storedProjects = await this.read();

    return new Map(
      storedProjects.flatMap((storedProject) =>
        storedProject.sessionIds.map((sessionId): [string, string] => [
          sessionId,
          storedProject.id,
        ]),
      ),
    );
  }

  /**
   * The project a session belongs to, whether a chat in it or one a flow of it runs in; null for
   * a session that is in none.
   */
  async sessionProject(sessionId: string): Promise<string | null> {
    const storedProjects = await this.read();
    const storedProject = storedProjects.find((candidate) =>
      [...candidate.sessionIds, ...candidate.workSessionIds].includes(sessionId),
    );

    return storedProject?.id ?? null;
  }

  /** What a turn in this session is told about its project; null for a chat that is in none. */
  async instructionsFor(sessionId: string): Promise<string | null> {
    const storedProjects = await this.read();
    const storedProject = storedProjects.find((candidate) =>
      [...candidate.sessionIds, ...candidate.workSessionIds].includes(sessionId),
    );

    return storedProject ? this.instructions(storedProject) : null;
  }

  /** What a run of this scheduled job is told about its project; null for a job that is in none. */
  async jobInstructions(jobId: string): Promise<string | null> {
    const storedProjects = await this.read();
    const storedProject = storedProjects.find((candidate) => candidate.jobIds.includes(jobId));

    return storedProject ? this.instructions(storedProject) : null;
  }

  private async instructions(storedProject: StoredProject): Promise<string> {
    const folder = await this.files
      .list(projectFolder(projectFolderName(storedProject)))
      .catch(() => null);

    return projectInstructions({
      name: storedProject.name,
      folderEntries: (folder?.entries ?? []).map((entry) =>
        entry.directory ? `${entry.name}/` : entry.name,
      ),
      instructions: storedProject.instructions,
      proposalWaiting: storedProject.proposedInstructions !== null,
      notes: (await this.files.readText(projectNotesFile(projectFolderName(storedProject)))) ?? '',
      folderPath: this.files.agentPath(projectFolder(projectFolderName(storedProject))),
      notesPath: this.files.agentPath(projectNotesFile(projectFolderName(storedProject))),
    });
  }

  /** Names a project's folder after the project's new name, and answers with the folder's name. */
  private async folderRenamed(
    storedProject: StoredProject,
    name: string,
    storedProjects: StoredProject[],
  ): Promise<string> {
    const folderName = projectFolderName(storedProject);
    const otherProjects = storedProjects.filter((candidate) => candidate.id !== storedProject.id);
    const projectsDirectory = await this.projectsDirectory();
    const renamedFolderName = projectId(
      name,
      takenFolderNames(otherProjects, projectsDirectory, folderName),
    );

    if (renamedFolderName === folderName) {
      return folderName;
    }

    // Only something made in the moment since the folder was read can hold the name now: the
    // project is renamed all the same, and its folder keeps the name it had.
    return this.files
      .renameDirectory(projectFolder(folderName), projectFolder(renamedFolderName))
      .then(
        () => renamedFolderName,
        () => folderName,
      );
  }

  private async projectsDirectory(): Promise<ProjectsDirectory> {
    const listing = await this.files.list(PROJECTS_DIRECTORY).catch(() => null);

    return {
      entryNames: (listing?.entries ?? []).map((entry) => entry.name),
      links: await this.files.links(PROJECTS_DIRECTORY),
    };
  }

  /** Fires whenever a project is made, changed or ended, or a chat joins or leaves one. */
  followChanges(): Observable<void> {
    return this.changes;
  }

  private async stored(id: string): Promise<StoredProject> {
    const storedProjects = await this.read();
    const storedProject = storedProjects.find((candidate) => candidate.id === id);

    if (!storedProject) {
      throw new NotFoundException('Project not found');
    }

    return storedProject;
  }

  private project(storedProject: StoredProject): Project {
    return {
      id: storedProject.id,
      name: storedProject.name,
      instructions: storedProject.instructions,
      folder: projectFolder(projectFolderName(storedProject)),
      chats: storedProject.sessionIds.length,
      approvesUnasked: storedProject.approvesUnasked,
      pinned: storedProject.pinned,
      replyMode: storedProject.replyMode,
      createdAt: storedProject.createdAt,
    };
  }

  /** Read from the file once, then held: this server is the only writer. */
  private read(): Promise<StoredProject[]> {
    this.projects ??= readFile(this.config.projectsFile, 'utf8')
      .then((fileText) => parseSchema(storedProjectsSchema, JSON.parse(fileText))[0] ?? [])
      .catch(() => []);

    return this.projects;
  }

  private async write(storedProjects: StoredProject[]): Promise<void> {
    this.projects = Promise.resolve(storedProjects);
    await mkdir(dirname(this.config.projectsFile), { recursive: true });
    await writeFile(this.config.projectsFile, JSON.stringify(storedProjects, null, 2), 'utf8');
    this.changes.next();
  }
}
