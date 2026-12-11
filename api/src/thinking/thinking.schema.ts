import { z } from 'zod';

export const thinkingSettingsSchema = z.object({
  keepEarlierThinking: z
    .boolean()
    .describe(
      "Whether the local model rereads its earlier turns' thinking; off, it sees only their answers",
    ),
});

/** As kept in `data/thinking.json`; a missing file is the default. */
export const storedThinkingSchema = z.object({
  keepEarlierThinking: z.boolean().default(false),
});
