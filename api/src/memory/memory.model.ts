import type { z } from 'zod';
import type { memorySchema, memoryStoreSchema, memoryUpdateSchema } from './memory.schema.js';

export type MemoryStore = z.infer<typeof memoryStoreSchema>;

export type Memory = z.infer<typeof memorySchema>;

export type MemoryUpdateInput = z.infer<typeof memoryUpdateSchema>;

export type MemoryStoreName = keyof Memory;

/** How Hermes separates one remembered entry from the next inside a memory file. */
export const ENTRY_SEPARATOR = '\n§\n';

export const MEMORY_DIRECTORY = 'memories';

/** Each store's file and the size Hermes holds it to (its `memory_char_limit` defaults). */
export const MEMORY_STORES = {
  notes: { fileName: 'MEMORY.md', limit: 2200 },
  user: { fileName: 'USER.md', limit: 1375 },
} as const;
