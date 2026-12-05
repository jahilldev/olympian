import { z } from 'zod';

export const healthSchema = z.object({
  hermes: z.boolean().describe('Whether the Hermes gateway answers and accepts this server'),
});
