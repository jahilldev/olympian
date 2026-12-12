import { z } from 'zod';
import { helperSchema } from '../helpers/helpers.schema.js';
import { replyStatsSchema } from '../usage/usage.schema.js';

const approvesUnaskedSchema = z
  .boolean()
  .describe(
    'Whether everything a reply in this chat asks permission for is approved for the person',
  );

/** The chats that approve by themselves, as kept in the data folder. */
export const unaskedChatsSchema = z.array(z.string());

export const sessionCreateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  projectId: z.string().min(1).optional().describe('The project the chat is started in'),
  approvesUnasked: approvesUnaskedSchema.optional(),
});

export const sessionUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    pinned: z.boolean(),
    projectId: z
      .string()
      .min(1)
      .nullable()
      .describe('The project the chat is moved into; null to take it out of its project'),
    approvesUnasked: approvesUnaskedSchema,
  })
  .partial();

const imageDataUrlSchema = z
  .string()
  .max(3_000_000)
  .regex(
    /^data:image\/(png|jpeg|webp|gif);base64,/,
    'An image must be a PNG, JPEG, WebP or GIF data URL',
  );

export const locationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const replyModeSchema = z.enum(['quick', 'thorough', 'research']);

/** The mode each chat's last message was sent with, null for Standard, as kept in the data folder. */
export const chatModesSchema = z.record(z.string(), replyModeSchema.nullable());

/** About how much of the context each chat made shorter fills, until a reply measures it. */
export const contextEstimatesSchema = z.record(z.string(), z.number());

export const messageSendSchema = z.object({
  message: z.string().trim().min(1).max(20_000),
  images: z.array(imageDataUrlSchema).max(4).optional().describe('Images as data URLs'),
  files: z
    .array(z.string().min(1).max(1000))
    .max(10)
    .optional()
    .describe('Workspace paths of files to attach'),
  model: z
    .string()
    .min(1)
    .max(200)
    .optional()
    .describe('A model the model server offers, in place of the default'),
  location: locationSchema.optional().describe('Where the phone is, when its owner shares it'),
  mode: replyModeSchema
    .optional()
    .describe(
      'How much work the reply is worth: a quick answer, a thorough one, or research written up as a report. Absent is the usual amount',
    ),
});

export const rewindSchema = z.object({
  messageId: z
    .string()
    .regex(/^\d+$/)
    .describe('The user message to go back to; it and all after it are removed'),
});

export const approvalChoiceSchema = z.enum(['once', 'session', 'always', 'deny']);

export const approvalSchema = z.object({ choice: approvalChoiceSchema });

export const searchQuerySchema = z.object({ q: z.string().trim().min(2).max(200) });

export const searchHitSchema = z.object({
  sessionId: z.string(),
  messageId: z.string(),
  title: z.string().nullable().describe("The chat's title"),
  role: z.enum(['user', 'assistant']),
  parts: z
    .array(z.object({ text: z.string(), match: z.boolean() }))
    .describe('The text around the match, in order, with the matching words marked'),
  sentAt: z.string().nullable(),
});

export const steerSchema = z.object({
  message: z.string().trim().min(1).max(4_000),
});

export const compactSchema = z.object({
  thorough: z
    .boolean()
    .default(false)
    .describe(
      'Let the model think before it writes the summary: about three times slower, and it keeps more detail',
    ),
});

export const hermesCompactSchema = z.object({
  compacted: z.boolean().optional(),
  error: z.string().optional(),
  tokensRemoved: z.number().optional(),
});

export const runningSchema = z.object({
  running: z.number().describe('How many chats are being answered or made shorter now'),
  free: z
    .number()
    .describe('How many more conversations the model can take on without one waiting'),
});

export const sessionSchema = z.object({
  id: z.string(),
  title: z.string().nullable(),
  preview: z.string().nullable(),
  lastActiveAt: z.string().nullable().describe('ISO time of the last message'),
  running: z.boolean().describe('Whether a reply is being written now'),
  helpers: z
    .array(helperSchema)
    .describe('The helpers the chat handed work to that are still at it, after its reply ended'),
  compacting: z
    .boolean()
    .describe('Whether its earlier turns are being replaced with a summary now'),
  pinned: z.boolean(),
  projectId: z.string().nullable().describe('The project the chat is in, if any'),
  approvesUnasked: approvesUnaskedSchema,
  replyMode: replyModeSchema
    .nullable()
    .optional()
    .describe(
      'The mode its last message was sent with, null for Standard; absent for a chat with none kept, which starts in its project default',
    ),
  tokens: z.number().describe('Tokens read and written across the session'),
  estimatedContextTokens: z
    .number()
    .nullable()
    .describe(
      'About how much of the context the chat fills since it was made shorter, until its next reply measures it; null when there is no such estimate',
    ),
});

export const toolUseSchema = z.object({
  name: z.string(),
  detail: z.string().nullable().describe('What the tool was asked: a query, a URL, a command'),
});

export const messageNoticeSchema = z.enum(['helpersFinished', 'helpersContinue']);

export const messageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  sentAt: z.string().nullable(),
  tools: z.array(toolUseSchema).describe('Tools the assistant used before writing this message'),
  thinking: z.string().nullable().describe('The reasoning behind an assistant message'),
  images: z.number().describe('How many images the message carried'),
  files: z
    .array(z.string())
    .describe('Workspace paths: files attached to a user message, or files a reply wrote or names'),
  stats: replyStatsSchema
    .nullable()
    .describe('How the reply this message answers went; null for any other message'),
  notice: messageNoticeSchema
    .nullable()
    .describe(
      "What a message no one typed is: helpers' results Hermes added, or Olympian's word to act on them; null for any other",
    ),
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
  pinned: z.boolean().nullish(),
  input_tokens: z.number().nullish(),
  output_tokens: z.number().nullish(),
});

export const hermesSessionListSchema = z.object({ data: z.array(hermesSessionSchema) });

export const hermesSessionEnvelopeSchema = z.object({ session: hermesSessionSchema });

const hermesContentPartSchema = z.looseObject({
  type: z.string().optional(),
  text: z.string().optional(),
  image_url: z.looseObject({ url: z.string().optional() }).optional(),
});

export const hermesMessageSchema = z.object({
  id: z.union([z.string(), z.number()]),
  role: z.string(),
  content: z.union([z.string(), z.array(hermesContentPartSchema)]).nullish(),
  timestamp: z.number().nullish(),
  reasoning: z.string().nullish(),
  display_kind: z.string().nullish(),
  tool_calls: z
    .array(
      z.looseObject({
        function: z
          .looseObject({ name: z.string().optional(), arguments: z.string().optional() })
          .optional(),
      }),
    )
    .nullish(),
});

/** What the Olympian plugin's `search` prints. Matching words sit between `>>>` and `<<<`. */
export const hermesSearchSchema = z.object({
  hits: z.array(
    z.object({
      session_id: z.string(),
      message_id: z.number(),
      role: z.string(),
      snippet: z.string().nullish(),
      timestamp: z.number().nullish(),
    }),
  ),
});

/** What the Olympian plugin's `rewind` prints. */
export const hermesRewindSchema = z.object({
  removed: z.number().optional(),
  error: z.string().optional(),
});

export const hermesMessageListSchema = z.object({ data: z.array(hermesMessageSchema) });

/** A run as Hermes reports it, as far as answering what it waits on needs. */
export const hermesRunSchema = z.object({
  execution_generation: z.number().int().optional(),
  pending_controls: z.array(z.object({ prompt_id: z.string(), kind: z.string() })).default([]),
});
