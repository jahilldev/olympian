import { z } from 'zod';

export const helperStartedSchema = z.object({
  parentSessionId: z.string().min(1).max(300).describe('The chat, or the helper, that started it'),
  childSessionId: z.string().min(1).max(300),
  goal: z.string().max(4000).default(''),
});

export const helperStoppedSchema = z.object({
  childSessionId: z.string().min(1).max(300),
});

export const helperSchema = z.object({
  goal: z.string().describe('What the helper was asked to do'),
  startedAt: z.string().describe('ISO time it started'),
});

/** The part of the gateway's detailed health that counts the delegations running now. */
export const gatewayReadinessSchema = z.object({
  readiness: z.object({
    checks: z.object({
      background_queues: z.object({ active_delegations: z.number() }),
    }),
  }),
});
