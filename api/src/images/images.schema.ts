import { z } from 'zod';

export const webImageQuerySchema = z.object({
  url: z
    .string()
    .max(4000)
    .url()
    .refine((url) => /^https?:\/\//i.test(url), 'Only a web address')
    .describe('The address of a picture on the web'),
  folder: z
    .string()
    .max(1000)
    .default('')
    .describe("The project folder to keep it in; empty keeps it at the workspace's root"),
});

export const imageFileQuerySchema = z.object({
  path: z.string().max(1000).describe('A picture inside the workspace'),
});
