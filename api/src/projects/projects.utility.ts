import type { StoredProject } from './projects.model.js';
import {
  FALLBACK_PROJECT_ID,
  PROJECTS_DIRECTORY,
  PROJECT_ID_MAX_LENGTH,
  PROJECT_FOLDER_ENTRIES_LIMIT,
  PROJECT_NOTES_FILE,
  PROJECT_NOTES_TURN_LIMIT,
  type ProjectBriefing,
} from './projects.model.js';

/**
 * A project's id, which is also its folder's name: the name in lower case with dashes, numbered
 * when another project already has it ("Kitchen refit" → "kitchen-refit", then "kitchen-refit-2").
 */
export function projectId(name: string, takenIds: string[]): string {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, PROJECT_ID_MAX_LENGTH)
      .replace(/^-+|-+$/g, '') || FALLBACK_PROJECT_ID;
  let candidateId = slug;

  for (let copyNumber = 2; takenIds.includes(candidateId); copyNumber += 1) {
    candidateId = `${slug}-${copyNumber}`;
  }

  return candidateId;
}

/** A project's folder, as a workspace path. */
export function projectFolder(id: string): string {
  return `${PROJECTS_DIRECTORY}/${id}`;
}

/** A project's notes file, as a workspace path. */
export function projectNotesFile(id: string): string {
  return `${projectFolder(id)}/${PROJECT_NOTES_FILE}`;
}

/**
 * What a chat in a project is told at each turn: whose chat it is, where its files go, what the
 * user asked of every chat in it, and what earlier chats wrote down. The notes are read fresh
 * each turn, so a line one chat adds reaches the others on their next message.
 */
export function projectInstructions(briefing: ProjectBriefing): string {
  const notes = briefing.notes.trim();
  const sections = [
    `This chat belongs to the project "${briefing.name}".`,
    `The project's folder is ${briefing.folderPath}. Every file you write or download for this project goes in it: name each one by its full path, starting with ${briefing.folderPath}/, and change to that folder before running a command, since your tools start somewhere else. A file left outside it is lost to the project. Look in it first for files the project already has.`,
    folderContents(briefing.folderEntries),
    briefing.instructions
      ? `What the user asks of every chat in this project:\n${briefing.instructions}`
      : null,
    `The project's notes, shared by every chat in it (${briefing.notesPath}):\n${
      notes ? notes.slice(0, PROJECT_NOTES_TURN_LIMIT) : 'Nothing has been noted yet.'
    }`,
    notes.length > PROJECT_NOTES_TURN_LIMIT
      ? 'The notes are longer than what is shown here; read the file for the rest.'
      : null,
    `When something is decided or learned that later chats in this project will need, add it to the notes file as one short line that starts with the date. Leave out what only matters to this chat, and never remove a line the user has not asked you to remove. What belongs to this project goes in that file and not in your own memory, which every chat outside the project reads too.`,
  ];

  return sections.filter((section) => section !== null).join('\n\n');
}

/**
 * What the project's folder holds, said outright: a chat that is not told looks for itself, and
 * reading a folder as if it were a file is how that goes wrong.
 */
function folderContents(folderEntries: string[]): string {
  if (folderEntries.length === 0) {
    return 'The folder is empty so far.';
  }

  const namedEntries = folderEntries.slice(0, PROJECT_FOLDER_ENTRIES_LIMIT).join(', ');
  const unnamedCount = folderEntries.length - PROJECT_FOLDER_ENTRIES_LIMIT;

  return unnamedCount > 0
    ? `The folder holds: ${namedEntries}, and ${unnamedCount} more.`
    : `The folder holds: ${namedEntries}.`;
}

/** The projects with a chat in the one named and in no other; in none when no project is named. */
export function withSessionMoved(
  storedProjects: StoredProject[],
  sessionId: string,
  projectId: string | null,
): StoredProject[] {
  return storedProjects.map((storedProject) => {
    const otherSessionIds = storedProject.sessionIds.filter((heldId) => heldId !== sessionId);

    return {
      ...storedProject,
      sessionIds:
        storedProject.id === projectId ? [...otherSessionIds, sessionId] : otherSessionIds,
    };
  });
}
