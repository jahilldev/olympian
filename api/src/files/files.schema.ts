import { z } from 'zod';

export const fileQuerySchema = z.object({
  path: z.string().max(1000).default('').describe('Path inside the workspace; empty is its root'),
});

export const shareSchema = z.object({
  title: z.string().max(500).optional(),
  text: z.string().max(20_000).optional(),
  url: z.string().max(2_000).optional(),
});

export const fileEntrySchema = z.object({
  name: z.string(),
  path: z.string().describe('Path inside the workspace'),
  directory: z.boolean(),
  size: z.number().describe('Bytes; 0 for a directory'),
  modifiedAt: z.string(),
  sessionId: z.string().nullable().describe('The chat that wrote the file, when one did'),
});

export const fileOriginsSchema = z
  .record(z.string(), z.string())
  .describe('The chat that last wrote each file, by workspace path');

export const fileListingSchema = z.object({
  path: z.string(),
  entries: z.array(fileEntrySchema),
});
