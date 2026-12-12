import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createReadStream, type ReadStream } from 'node:fs';
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  readlink,
  realpath,
  rename,
  rm,
  stat,
  symlink,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { parseSchema } from '../common/schema.utility.js';
import { FilesConfig } from './files.config.js';
import {
  UPLOADS_DIRECTORY,
  type FileEntry,
  type FileListing,
  type FileOrigins,
  type UploadedFile,
} from './files.model.js';
import {
  isInside,
  mentionedPaths,
  numberedFileName,
  safeFileName,
  sortedEntries,
} from './files.utility.js';
import { fileOriginsSchema } from './files.schema.js';

@Injectable()
export class FilesService {
  private origins: Promise<FileOrigins> | null = null;

  constructor(private readonly config: FilesConfig) {}

  /**
   * Notes the chat that wrote these workspace files. Hermes keeps no record of which session a
   * file came from, so it is kept here, and a file written again belongs to the later chat.
   */
  async recordOrigin(sessionId: string, paths: string[]): Promise<void> {
    if (paths.length === 0) {
      return;
    }

    const origins = await this.readOrigins();

    for (const path of paths) {
      origins[path] = sessionId;
    }

    await this.writeOrigins(origins);
  }

  /** Drops a deleted chat from the files it wrote, which then say nothing of where they came from. */
  async forgetOrigin(sessionId: string): Promise<void> {
    const origins = await this.readOrigins();
    const writtenPaths = Object.keys(origins).filter((path) => origins[path] === sessionId);

    if (writtenPaths.length === 0) {
      return;
    }

    for (const path of writtenPaths) {
      delete origins[path];
    }

    await this.writeOrigins(origins);
  }

  /**
   * What a workspace directory holds. A workspace that does not exist yet lists as empty.
   *
   * @throws NotFoundException when the path is not a directory inside the workspace.
   */
  async list(path: string): Promise<FileListing> {
    const workspace = await this.workspaceRoot();

    if (!workspace) {
      return { path: '', entries: [] };
    }

    const directory = await this.resolveInside(workspace, path);
    const names = await readdir(directory).catch(() => {
      throw new NotFoundException('No such folder in the workspace');
    });

    const entries = await Promise.all(
      names.map((name) => this.entry(workspace, join(directory, name))),
    );

    return {
      path: relative(workspace, directory),
      entries: sortedEntries(entries.filter((entry) => entry !== null)),
    };
  }

  /**
   * Opens a workspace file for reading.
   *
   * @throws NotFoundException when the path is not a file inside the workspace.
   */
  async open(path: string): Promise<{ name: string; size: number; content: ReadStream }> {
    const workspace = await this.workspaceRoot();

    if (!workspace) {
      throw new NotFoundException('No such file in the workspace');
    }

    const file = await this.resolveInside(workspace, path);
    const fileStat = await stat(file);

    if (!fileStat.isFile()) {
      throw new NotFoundException('No such file in the workspace');
    }

    return { name: basename(file), size: fileStat.size, content: createReadStream(file) };
  }

  /**
   * Writes uploaded files into a workspace folder, making the folder if need be. A name already
   * taken is numbered, so nothing the assistant wrote is replaced.
   *
   * @throws BadRequestException when the folder is outside the workspace.
   */
  async save(directoryPath: string, uploads: UploadedFile[]): Promise<FileEntry[]> {
    const directory = await this.directoryInside(directoryPath);
    const workspace = await realpath(this.config.workspace);
    const savedEntries: FileEntry[] = [];

    for (const upload of uploads) {
      const location = await this.freeLocation(directory, safeFileName(upload.originalname));

      await writeFile(location, upload.buffer);

      const savedEntry = await this.entry(workspace, location);

      if (savedEntry) {
        savedEntries.push(savedEntry);
      }
    }

    return savedEntries;
  }

  /**
   * Keeps a piece of text as a file where attachments go, so a chat can be started about it.
   *
   * @throws BadRequestException when the workspace cannot take it.
   */
  async keepText(fileName: string, fileText: string): Promise<FileEntry> {
    const [savedEntry] = await this.save(UPLOADS_DIRECTORY, [
      { originalname: fileName, buffer: Buffer.from(fileText, 'utf8') },
    ]);

    if (!savedEntry) {
      throw new BadRequestException('The workspace could not take that file');
    }

    return savedEntry;
  }

  /**
   * Makes a workspace folder, and the folders on the way to it, when they are not there yet.
   *
   * @throws BadRequestException when the folder is outside the workspace.
   */
  async makeDirectory(directoryPath: string): Promise<void> {
    await this.directoryInside(directoryPath);
  }

  /**
   * Gives a workspace folder another name beside its old one, and leaves a link under the old
   * name, so a path written down before the change still leads to what it led to. A link that
   * already led to the folder is turned to its new name, and one under the new name itself gives
   * way to the folder. A folder that is not there is made under the new name.
   *
   * @throws BadRequestException when either folder is outside the workspace, or they are not side by side.
   * @throws ConflictException when something else already has the new name.
   */
  async renameDirectory(fromPath: string, toPath: string): Promise<void> {
    const parent = await this.directoryInside(dirname(fromPath));
    const fromName = basename(fromPath);
    const toName = basename(toPath);

    if (resolve(parent, toName) !== (await this.unresolvedInside(toPath))) {
      throw new BadRequestException('A folder is renamed where it is, not moved');
    }

    const links = await this.linksIn(parent);

    if (links[toName] === fromName) {
      await unlink(join(parent, toName));
    } else if (await lstat(join(parent, toName)).catch(() => null)) {
      throw new ConflictException('Something in the workspace already has that name');
    }

    const moved = await rename(join(parent, fromName), join(parent, toName)).then(
      () => true,
      () => false,
    );

    if (!moved) {
      await mkdir(join(parent, toName), { recursive: true });

      return;
    }

    for (const linkName of Object.keys(links)) {
      if (links[linkName] === fromName && linkName !== toName) {
        await unlink(join(parent, linkName));
        await symlink(toName, join(parent, linkName));
      }
    }

    await symlink(toName, join(parent, fromName));
    await this.moveOrigins(fromPath, toPath);
  }

  /**
   * Deletes a workspace folder and everything in it, with the links beside it that led to it. A
   * folder that is not there is already gone.
   *
   * @throws BadRequestException when the folder is outside the workspace, or is the workspace itself.
   */
  async removeDirectory(directoryPath: string): Promise<void> {
    const workspace = await realpath(this.config.workspace);
    const requestedLocation = await this.unresolvedInside(directoryPath);

    if (requestedLocation === workspace) {
      throw new BadRequestException('The workspace itself is never deleted');
    }

    // The folders on the way are resolved, so a link among them cannot carry the delete outside.
    const parent = await realpath(dirname(requestedLocation)).catch(() => null);

    if (!parent || !isInside(workspace, parent)) {
      return;
    }

    const location = join(parent, basename(requestedLocation));
    const ownStat = await lstat(location).catch(() => null);

    if (!ownStat?.isDirectory()) {
      return;
    }

    const links = await this.linksIn(parent);

    for (const linkName of Object.keys(links)) {
      if (links[linkName] === basename(location)) {
        await unlink(join(parent, linkName));
      }
    }

    await rm(location, { recursive: true, force: true });
    await this.forgetOriginsUnder(relative(workspace, location));
  }

  /**
   * The links a workspace folder holds, each with the name beside it that it leads to. A link is
   * never listed among a folder's entries: what it leads to is listed where it is.
   */
  async links(directoryPath: string): Promise<Record<string, string>> {
    return this.linksIn(await this.directoryInside(directoryPath));
  }

  /** A workspace text file's words, or null when there is no such file. */
  async readText(path: string): Promise<string | null> {
    const workspace = await this.workspaceRoot();
    const file = workspace ? await this.resolveInside(workspace, path).catch(() => null) : null;

    return file ? readFile(file, 'utf8').catch(() => null) : null;
  }

  /**
   * Writes a workspace text file, replacing what it held and making its folder if need be.
   *
   * @throws BadRequestException when the path is outside the workspace.
   */
  async writeText(path: string, fileText: string): Promise<void> {
    await this.writeInside(path, fileText);
  }

  /**
   * Writes a workspace file's bytes, replacing what it held and making its folder if need be.
   *
   * @throws BadRequestException when the path is outside the workspace.
   */
  async writeBytes(path: string, bytes: Uint8Array): Promise<void> {
    await this.writeInside(path, bytes);
  }

  /** Whether a workspace file is there. */
  async exists(path: string): Promise<boolean> {
    const workspace = await this.workspaceRoot();
    const file = workspace ? await this.resolveInside(workspace, path).catch(() => null) : null;

    return file ? (await stat(file)).isFile() : false;
  }

  /**
   * Deletes one workspace file. Folders are left to the assistant.
   *
   * @throws NotFoundException when the path is not a file inside the workspace.
   */
  async remove(path: string): Promise<void> {
    const workspace = await this.workspaceRoot();
    const file = workspace ? await this.resolveInside(workspace, path) : null;

    if (!file || !(await stat(file)).isFile()) {
      throw new NotFoundException('No such file in the workspace');
    }

    await unlink(file);
  }

  /** A workspace path as the assistant names it. */
  agentPath(path: string): string {
    return join(this.config.agentRoot, path);
  }

  /**
   * The workspace files a text names (a reply, a tool's arguments, a task's output) that are
   * there to open, as workspace paths.
   */
  async mentioned(text: string): Promise<string[]> {
    const candidatePaths = mentionedPaths(text, this.config.agentRoot);

    if (candidatePaths.length === 0) {
      return [];
    }

    const workspace = await this.workspaceRoot();

    if (!workspace) {
      return [];
    }

    const checkedPaths = await Promise.all(
      candidatePaths.map(async (candidatePath) => {
        const location = await realpath(resolve(workspace, candidatePath)).catch(() => null);
        const isFile =
          location !== null &&
          isInside(workspace, location) &&
          (await stat(location)
            .then((found) => found.isFile())
            .catch(() => false));

        return isFile ? relative(workspace, location) : null;
      }),
    );

    return checkedPaths.filter((path) => path !== null);
  }

  private async freeLocation(directory: string, fileName: string): Promise<string> {
    let candidateName = fileName;

    for (
      let copyNumber = 2;
      await stat(join(directory, candidateName)).catch(() => null);
      copyNumber += 1
    ) {
      candidateName = numberedFileName(fileName, copyNumber);
    }

    return join(directory, candidateName);
  }

  /** The real location of a workspace folder, made when it is not there yet. */
  private async directoryInside(directoryPath: string): Promise<string> {
    await mkdir(this.config.workspace, { recursive: true });

    const workspace = await realpath(this.config.workspace);
    const requestedDirectory = resolve(workspace, directoryPath);

    if (!isInside(workspace, requestedDirectory)) {
      throw new BadRequestException('That folder is outside the workspace');
    }

    await mkdir(requestedDirectory, { recursive: true });

    return this.resolveInside(workspace, directoryPath);
  }

  private workspaceRoot(): Promise<string | null> {
    return realpath(this.config.workspace).catch(() => null);
  }

  /**
   * The real location of a workspace path. Links are followed before the check, so a link the
   * assistant made inside the workspace cannot lead a reader out of it.
   */
  private async resolveInside(workspace: string, path: string): Promise<string> {
    const location = await realpath(resolve(workspace, path)).catch(() => null);

    if (!location || !isInside(workspace, location)) {
      throw new NotFoundException('No such path in the workspace');
    }

    return location;
  }

  private async entry(workspace: string, location: string): Promise<FileEntry | null> {
    const ownStat = await lstat(location).catch(() => null);
    const entryStat = ownStat?.isSymbolicLink() ? null : await stat(location).catch(() => null);

    if (!entryStat) {
      return null;
    }

    const path = relative(workspace, location);
    const origins = await this.readOrigins();

    return {
      name: basename(location),
      path,
      sessionId: origins[path] ?? null,
      directory: entryStat.isDirectory(),
      size: entryStat.isDirectory() ? 0 : entryStat.size,
      modifiedAt: entryStat.mtime.toISOString(),
    };
  }

  private async linksIn(directory: string): Promise<Record<string, string>> {
    const links: Record<string, string> = {};

    for (const name of await readdir(directory)) {
      const target = await readlink(join(directory, name)).catch(() => null);

      if (target !== null) {
        links[name] = target;
      }
    }

    return links;
  }

  /** Where a workspace path would be, whether or not anything is there yet. */
  private async unresolvedInside(path: string): Promise<string> {
    const workspace = await realpath(this.config.workspace);
    const location = resolve(workspace, path);

    if (!isInside(workspace, location)) {
      throw new BadRequestException('That folder is outside the workspace');
    }

    return location;
  }

  private async writeInside(path: string, content: string | Uint8Array): Promise<void> {
    const directory = await this.directoryInside(dirname(path));
    const workspace = await realpath(this.config.workspace);
    // A file already there is resolved first, so a link the assistant left in its place is
    // followed and checked before anything is written through it.
    const existingFile = await realpath(join(directory, basename(path))).catch(() => null);

    if (existingFile && !isInside(workspace, existingFile)) {
      throw new BadRequestException('That file is outside the workspace');
    }

    await writeFile(existingFile ?? join(directory, basename(path)), content);
  }

  /** Drops the record of which chat wrote each file in a folder that is gone. */
  private async forgetOriginsUnder(directoryPath: string): Promise<void> {
    const origins = await this.readOrigins();
    const removedPaths = Object.keys(origins).filter((path) =>
      path.startsWith(`${directoryPath}/`),
    );

    if (removedPaths.length === 0) {
      return;
    }

    for (const path of removedPaths) {
      delete origins[path];
    }

    await this.writeOrigins(origins);
  }

  /** Keeps the record of which chat wrote a file with the file, when its folder is renamed. */
  private async moveOrigins(fromPath: string, toPath: string): Promise<void> {
    const origins = await this.readOrigins();
    const movedPaths = Object.keys(origins).filter((path) => path.startsWith(`${fromPath}/`));

    if (movedPaths.length === 0) {
      return;
    }

    for (const path of movedPaths) {
      origins[`${toPath}${path.slice(fromPath.length)}`] = origins[path];
      delete origins[path];
    }

    await this.writeOrigins(origins);
  }

  /** Read from the file once, then held: this server is the only writer. */
  private readOrigins(): Promise<FileOrigins> {
    this.origins ??= readFile(this.config.originsFile, 'utf8')
      .then((fileText) => parseSchema(fileOriginsSchema, JSON.parse(fileText))[0] ?? {})
      .catch(() => ({}));

    return this.origins;
  }

  private async writeOrigins(origins: FileOrigins): Promise<void> {
    await mkdir(dirname(this.config.originsFile), { recursive: true });
    await writeFile(this.config.originsFile, JSON.stringify(origins), 'utf8');
  }
}
