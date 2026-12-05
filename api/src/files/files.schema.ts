import { z } from 'zod';

export const fileQuerySchema = z.object({
  path: z.string().max(1000).default('').describe('Path inside the workspace; empty is its root'),
});

export const fileEntrySchema = z.object({
  name: z.string(),
  path: z.string().describe('Path inside the workspace'),
  directory: z.boolean(),
  size: z.number().describe('Bytes; 0 for a directory'),
  modifiedAt: z.string(),
});

export const fileListingSchema = z.object({
  path: z.string(),
  entries: z.array(fileEntrySchema),
});
