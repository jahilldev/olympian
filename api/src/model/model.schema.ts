import { z } from 'zod';

export const modelOverviewSchema = z.object({
  reachable: z.boolean().describe('Whether the model server answers'),
  default: z.string().describe('The model the assistant uses unless a message names another'),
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
