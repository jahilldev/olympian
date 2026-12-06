import { z } from 'zod';

const projectNameSchema = z.string().trim().min(1).max(60);

const projectInstructionsSchema = z.string().trim().max(8000);

export const projectCreateSchema = z.object({
  name: projectNameSchema,
  instructions: projectInstructionsSchema.optional(),
});

export const projectUpdateSchema = z
  .object({
    name: projectNameSchema,
    instructions: projectInstructionsSchema,
    notes: z.string().max(40_000),
  })
  .partial();

export const storedProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  instructions: z.string(),
  sessionIds: z.array(z.string()),
  workSessionIds: z.array(z.string()).default([]),
  createdAt: z.string(),
});

export const storedProjectsSchema = z.array(storedProjectSchema);

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  instructions: z.string().describe('What every chat in the project is told'),
  folder: z.string().describe("The project's folder, as a workspace path"),
  chats: z.number().describe('How many chats the project holds'),
  createdAt: z.string(),
});

export const projectDetailSchema = projectSchema.extend({
  notes: z.string().describe('What the assistant has written down for later chats'),
});
