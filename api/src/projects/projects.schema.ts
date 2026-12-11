import { z } from 'zod';
import { replyModeSchema } from '../chat/chat.schema.js';

const projectNameSchema = z.string().trim().min(1).max(60);

const projectInstructionsSchema = z.string().trim().max(8000);

const projectApprovesUnaskedSchema = z
  .boolean()
  .describe(
    'Whether a chat started in the project approves what the assistant asks to do by itself',
  );

const projectReplyModeSchema = replyModeSchema
  .nullable()
  .describe(
    'How much thinking a message in one of its chats asks for unless another is chosen; null is the usual amount',
  );

const projectPinnedSchema = z
  .boolean()
  .describe('Whether the project is kept at the top of the list of projects');

export const projectCreateSchema = z.object({
  name: projectNameSchema,
  instructions: projectInstructionsSchema.optional(),
});

export const projectUpdateSchema = z
  .object({
    name: projectNameSchema,
    instructions: projectInstructionsSchema,
    notes: z.string().max(40_000),
    approvesUnasked: projectApprovesUnaskedSchema,
    pinned: projectPinnedSchema,
    replyMode: projectReplyModeSchema,
    declineProposal: z.boolean().describe('Turns down the instructions a chat proposed'),
  })
  .partial();

export const storedProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  folder: z
    .string()
    .optional()
    .describe('The name of its workspace folder; one never renamed has none, and its id is it'),
  instructions: z.string(),
  proposedInstructions: z.string().nullable().default(null),
  sessionIds: z.array(z.string()),
  workSessionIds: z.array(z.string()).default([]),
  jobIds: z.array(z.string()).default([]),
  approvesUnasked: z.boolean().default(false),
  pinned: z.boolean().default(false),
  replyMode: projectReplyModeSchema.default(null),
  createdAt: z.string(),
});

export const jobBriefingRequestSchema = z.object({ jobId: z.string().min(1).max(100) });

export const jobCreatedSchema = z.object({
  jobId: z.string().min(1).max(100),
  sessionId: z.string().max(300).default('').describe('The chat the job was made in'),
});

export const instructionsProposedSchema = z.object({
  sessionId: z.string().min(1).max(300).describe('The chat that proposes them'),
  instructions: projectInstructionsSchema.min(1),
});

export const storedProjectsSchema = z.array(storedProjectSchema);

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  instructions: z.string().describe('What every chat in the project is told'),
  folder: z.string().describe("The project's folder, as a workspace path"),
  chats: z.number().describe('How many chats the project holds'),
  approvesUnasked: projectApprovesUnaskedSchema,
  pinned: projectPinnedSchema,
  replyMode: projectReplyModeSchema,
  createdAt: z.string(),
});

export const projectDetailSchema = projectSchema.extend({
  notes: z.string().describe('What the assistant has written down for later chats'),
  proposedInstructions: z
    .string()
    .nullable()
    .describe('What a chat would have the instructions be, until the person approves or declines'),
});
