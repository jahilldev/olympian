import { z } from 'zod';

export const characterSchema = z.object({
  text: z.string().describe('How the assistant is told to be, as it reads it'),
  changed: z.boolean().describe('Whether it differs from the character Achilles ships with'),
  limit: z.number().describe('Characters it may hold'),
});

export const characterUpdateSchema = z.object({
  text: z.string().trim().min(1).max(8000),
});
