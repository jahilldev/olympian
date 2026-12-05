import { z } from 'zod';

export const healthSchema = z.object({
  hermes: z.boolean().describe('Whether the Hermes gateway answers and accepts this server'),
});

export const systemSchema = z.object({
  memory: z
    .object({
      totalBytes: z.number(),
      availableBytes: z.number().describe('What a new program could take without swapping'),
    })
    .nullable()
    .describe('Null where the machine does not report it'),
  services: z.array(
    z.object({
      name: z.string(),
      running: z.boolean(),
      detail: z.string().nullable().describe('What it is doing, when it says'),
    }),
  ),
  problems: z
    .array(
      z.object({
        at: z.string().nullable().describe('ISO time it was last logged'),
        level: z.enum(['error', 'warning']),
        source: z.string().describe('The part of Hermes that logged it'),
        message: z.string(),
        count: z.number().describe('How many times in a row it was logged'),
      }),
    )
    .describe("The newest of Hermes' logged errors and warnings, newest first"),
});
