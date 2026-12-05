import { z } from 'zod';

export const voiceSchema = z.object({
  transcription: z.boolean().describe('Whether the model server turns speech into text'),
  speech: z.boolean().describe('Whether the model server reads text aloud'),
});

export const transcriptSchema = z.object({ text: z.string() });

export const speechRequestSchema = z.object({ text: z.string().trim().min(1).max(6000) });

/** What an OpenAI-compatible transcription route answers. */
export const serverTranscriptSchema = z.looseObject({ text: z.string() });
