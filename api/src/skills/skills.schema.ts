import { z } from 'zod';

export const skillSchema = z.object({
  name: z.string(),
  description: z.string(),
  category: z.string(),
});

export const hermesSkillListSchema = z.object({
  data: z.array(
    z.looseObject({
      name: z.string(),
      description: z.string().nullish(),
      category: z.string().nullish(),
    }),
  ),
});
