import type { z } from 'zod';
import type {
  fileEntrySchema,
  fileOriginsSchema,
  fileListingSchema,
  fileQuerySchema,
  shareSchema,
} from './files.schema.js';

export type FileEntry = z.infer<typeof fileEntrySchema>;

export type FileOrigins = z.infer<typeof fileOriginsSchema>;

export type FileListing = z.infer<typeof fileListingSchema>;

export type ShareInput = z.infer<typeof shareSchema>;

export type FileQuery = z.infer<typeof fileQuerySchema>;

export const DEFAULT_WORKSPACE_DIR = '~/achilles-workspace';

/** A file as it arrives in an upload: the part of multer's file this module reads. */
export interface UploadedFile {
  originalname: string;
  buffer: Buffer;
}

/** Where the sandbox mounts the workspace; with `TERMINAL_BACKEND=local` the assistant sees the real path. */
export const SANDBOX_WORKSPACE = '/workspace';

export const LOCAL_TERMINAL_BACKEND = 'local';

/** Where a file sent from a chat or shared from another app is kept. */
export const UPLOADS_DIRECTORY = 'uploads';

export const MAX_UPLOAD_FILES = 10;

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export const FILE_NAME_LENGTH = 120;

/** In the data directory: which chat wrote each workspace file. */
export const FILE_ORIGINS_FILE = 'file-origins.json';
