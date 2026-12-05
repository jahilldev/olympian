import type { z } from 'zod';
import type { fileEntrySchema, fileListingSchema, fileQuerySchema } from './files.schema.js';

export type FileEntry = z.infer<typeof fileEntrySchema>;

export type FileListing = z.infer<typeof fileListingSchema>;

export type FileQuery = z.infer<typeof fileQuerySchema>;

export const DEFAULT_WORKSPACE_DIR = '~/achilles-workspace';
