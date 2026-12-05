import { z } from 'zod';

export const sessionCreateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
});

export const sessionRenameSchema = z.object({
  title: z.string().trim().min(1).max(120),
});

export const messageSendSchema = z.object({
  message: z.string().trim().min(1).max(20_000),
});

export const sessionSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  preview: z.string().nullable(),
  lastActiveAt: z.string().nullable().describe('ISO time of the last message'),
  running: z.boolean().describe('Whether a reply is being written now'),
});

export const messageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  sentAt: z.string().nullable(),
  tools: z.array(z.string()).describe('Tools the assistant used before writing this message'),
});

export const sessionDetailSchema = sessionSchema.extend({
  messages: z.array(messageSchema),
});

/** What Hermes returns for a session; times are epoch seconds. */
export const hermesSessionSchema = z.object({
  id: z.string(),
  title: z.string().nullish(),
  preview: z.string().nullish(),
  started_at: z.number().nullish(),
  last_active: z.number().nullish(),
});

export const hermesSessionListSchema = z.object({ data: z.array(hermesSessionSchema) });

export const hermesSessionEnvelopeSchema = z.object({ session: hermesSessionSchema });

const hermesContentPartSchema = z.looseObject({
  type: z.string().optional(),
  text: z.string().optional(),
});

export const hermesMessageSchema = z.object({
  id: z.union([z.string(), z.number()]),
  role: z.string(),
  content: z.union([z.string(), z.array(hermesContentPartSchema)]).nullish(),
  timestamp: z.number().nullish(),
  tool_calls: z
    .array(z.looseObject({ function: z.looseObject({ name: z.string().optional() }).optional() }))
    .nullish(),
});

export const hermesMessageListSchema = z.object({ data: z.array(hermesMessageSchema) });
