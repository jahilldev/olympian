import { z } from 'zod';

export const modelOverviewSchema = z.object({
  reachable: z.boolean().describe('Whether the model server answers'),
  default: z.string().describe('The model the assistant uses unless a message names another'),
  contextTokens: z.number().describe('How many tokens of conversation the model can hold'),
  models: z.array(
    z.object({
      id: z.string(),
      loaded: z.boolean().describe('In memory now; another model is loaded when first asked'),
      busy: z.boolean().describe('Answering a request now'),
    }),
  ),
});

export const modelListSchema = z.object({
  data: z.array(z.looseObject({ id: z.string(), labels: z.array(z.string()).nullish() })),
});

/** Lemonade's health report; other OpenAI-compatible servers have none, and that reads as nothing loaded. */
export const modelStatusSchema = z.looseObject({
  all_models_loaded: z
    .array(z.looseObject({ model_name: z.string(), is_busy: z.boolean().nullish() }))
    .nullish(),
});

export const modelSpeedSchema = z.object({
  generating: z.boolean().describe('Whether the model is writing now'),
  liveTokensPerSecond: z.number().describe('How fast it is writing now; 0 when it is not'),
  lastTokensPerSecond: z.number().describe('How fast it wrote its last reply'),
  lastContextTokens: z
    .number()
    .describe('What the last request read and wrote together: how full its conversation is'),
  lastSecondsToFirstToken: z
    .number()
    .describe('How long the last reply took to start, most of it reading the prompt'),
});

/** Lemonade's running statistics; other OpenAI-compatible servers have none. */
export const modelStatsSchema = z.looseObject({
  tokens_per_second: z.number().nullish(),
  time_to_first_token: z.number().nullish(),
  prompt_tokens: z.number().nullish(),
  output_tokens: z.number().nullish(),
  live: z
    .looseObject({
      active_requests: z.number().nullish(),
      estimated_tokens_per_second: z.number().nullish(),
    })
    .nullish(),
});
