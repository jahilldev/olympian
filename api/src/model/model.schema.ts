import { z } from 'zod';

export const cloudModelSchema = z.object({
  id: z.string().describe("OpenRouter's id for the model, such as anthropic/claude-sonnet-4.5"),
  name: z.string(),
  contextTokens: z.number().describe('How many tokens of conversation the model can hold'),
  inputPrice: z.number().describe('US dollars for a million tokens read'),
  outputPrice: z.number().describe('US dollars for a million tokens written'),
});

export const cloudKeySchema = z.object({ key: z.string().trim().min(10).max(300) });

export const cloudSearchSchema = z.object({
  query: z.string().trim().max(100).default('').describe('Words in the name or id of a model'),
});

export const cloudModelIdSchema = z.object({ id: z.string().min(1).max(200) });

export const cloudCreditSchema = z.object({
  remaining: z
    .number()
    .nullable()
    .describe('US dollars of credit left; null when OpenRouter does not say'),
});

/** What this server keeps of OpenRouter: the key, and the models picked out from its catalogue. */
export const storedCloudSchema = z.object({
  key: z.string().nullable().default(null),
  shortlist: z.array(cloudModelSchema).default([]),
});

export const openRouterModelsSchema = z.looseObject({
  data: z.array(
    z.looseObject({
      id: z.string(),
      name: z.string().nullish(),
      context_length: z.number().nullish(),
      pricing: z
        .looseObject({ prompt: z.string().nullish(), completion: z.string().nullish() })
        .nullish(),
      supported_parameters: z.array(z.string()).nullish(),
    }),
  ),
});

export const openRouterCreditsSchema = z.looseObject({
  data: z.looseObject({
    total_credits: z.number().nullish(),
    total_usage: z.number().nullish(),
  }),
});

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
  cloud: z
    .object({
      connected: z.boolean().describe('Whether an OpenRouter key is saved'),
      models: z
        .array(cloudModelSchema)
        .describe('The shortlist: the cloud models offered wherever a model is chosen'),
    })
    .describe('Models that run at OpenRouter, where what they are sent leaves this machine'),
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
