import type { z } from 'zod';
import type {
  instructionsProposedSchema,
  projectCreateSchema,
  projectDetailSchema,
  projectSchema,
  projectUpdateSchema,
  storedProjectSchema,
} from './projects.schema.js';

export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;

export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;

export type InstructionsProposedInput = z.infer<typeof instructionsProposedSchema>;

export type StoredProject = z.infer<typeof storedProjectSchema>;

export type Project = z.infer<typeof projectSchema>;

export type ProjectDetail = z.infer<typeof projectDetailSchema>;

/** What a project's chats are told at each turn, before it is put into words. */
export interface ProjectBriefing {
  name: string;
  instructions: string;
  /** Whether a change a chat proposed to the instructions is waiting for the user's approval. */
  proposalWaiting: boolean;
  notes: string;
  /** The names of what the project's folder holds at its top, folders with a trailing slash. */
  folderEntries: string[];
  /** The project's folder and its notes file, as the assistant names them. */
  folderPath: string;
  notesPath: string;
}

/** What the workspace's projects folder holds: the names of its folders and files, and its links with what each leads to. */
export interface ProjectsDirectory {
  entryNames: string[];
  links: Record<string, string>;
}

/** What a scheduled job's run is told about its project; null for a job that is in none. */
export interface JobBriefing {
  instructions: string | null;
}

/** Where a job the assistant made in a chat was put: the chat's project, or none. */
export interface JobPlace {
  projectId: string | null;
}

/** Instructions a chat has proposed for its project, waiting for the person to approve them. */
export interface InstructionsProposal {
  projectId: string;
  projectName: string;
  instructions: string;
}

export const PROJECTS_FILE = 'projects.json';

/** The workspace folder that holds one folder per project. */
export const PROJECTS_DIRECTORY = 'projects';

export const PROJECT_NOTES_FILE = 'NOTES.md';

export const PROJECT_ID_MAX_LENGTH = 40;

export const FALLBACK_PROJECT_ID = 'project';

/**
 * How much of a project's notes a turn carries. Notes past this are still in the file, which
 * the assistant is told where to find.
 */
export const PROJECT_NOTES_TURN_LIMIT = 12_000;

/** How many of the folder's entries a turn names; a folder with more is said to hold more. */
export const PROJECT_FOLDER_ENTRIES_LIMIT = 60;
