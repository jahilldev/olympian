import { z } from 'zod';

export const replyStatsSchema = z.object({
  tokensPerSecond: z
    .number()
    .nullable()
    .describe('How fast the answer was written; null when the model server keeps no figure'),
  outputTokens: z.number().describe('Tokens the model wrote over the whole reply, tools included'),
  inputTokens: z.number().describe('Tokens the model read over the whole reply'),
  contextTokens: z
    .number()
    .nullable()
    .default(null)
    .describe(
      'How much of the context the conversation filled when the reply ended; null when it was not measured',
    ),
  cost: z
    .number()
    .nullable()
    .default(null)
    .describe(
      'About what a cloud model charged for the reply, in US dollars at its list prices; null for a local model',
    ),
  seconds: z.number().describe('From the message being sent to the reply being finished'),
});

/** The file: sessions by id, each with the figures of its replies by the id of the answer. */
export const storedStatsSchema = z.record(z.string(), z.record(z.string(), replyStatsSchema));
