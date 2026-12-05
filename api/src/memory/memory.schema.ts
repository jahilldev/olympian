import { z } from 'zod';

export const memoryStoreSchema = z.object({
  entries: z.array(z.string()),
  used: z.number().describe('Characters the entries take'),
  limit: z.number().describe('Characters the store may hold'),
});

export const memorySchema = z.object({
  notes: memoryStoreSchema.describe('What the assistant has noted about its work and environment'),
  user: memoryStoreSchema.describe('What the assistant has learnt about its user'),
});

export const memoryUpdateSchema = z.object({
  store: z.enum(['notes', 'user']),
  entries: z.array(z.string().trim().min(1).max(2000)).max(100),
});
