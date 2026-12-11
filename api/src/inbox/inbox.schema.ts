import { z } from 'zod';
import { approvalChoiceSchema } from '../chat/chat.schema.js';

export const inboxItemSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('approval'),
      sessionId: z.string(),
      detail: z.string().describe('The command it wants to run, or what it wants to do'),
      choices: z.array(approvalChoiceSchema),
    })
    .describe('A reply stopped until it is allowed something'),
  z
    .object({
      kind: z.literal('handover'),
      flowId: z.string(),
      runId: z.string(),
      targetFlowId: z.string(),
      flowName: z.string(),
      targetName: z.string(),
      detail: z.string().describe('The start of the result the waiting flow would be given'),
    })
    .describe('A flow that finished and waits for a go-ahead to start the next'),
  z
    .object({
      kind: z.literal('instructions'),
      projectId: z.string(),
      projectName: z.string(),
      detail: z.string().describe('The start of the instructions proposed'),
    })
    .describe('New instructions a chat proposes for its project'),
  z
    .object({
      kind: z.literal('failure'),
      flowId: z.string(),
      flowName: z.string(),
      detail: z.string().describe('Why it failed'),
      failedAt: z.string(),
    })
    .describe('A flow whose newest run failed'),
]);

export const inboxSchema = z.object({
  items: z.array(inboxItemSchema).describe('What waits on the person, the most pressing first'),
});
