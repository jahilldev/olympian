import type { z } from 'zod';
import type { speechRequestSchema, voiceSchema } from './voice.schema.js';

export type Voice = z.infer<typeof voiceSchema>;

export type SpeechInput = z.infer<typeof speechRequestSchema>;

/** A recording as it arrives in an upload: the part of multer's file this module reads. */
export interface Recording {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}

export const DEFAULT_SPEECH_VOICE = 'af_heart';

export const SPEECH_FORMAT = 'mp3';

export const SPEECH_CONTENT_TYPE = 'audio/mpeg';

/** A minute or two of speech as 16 kHz mono WAV, which is how the app sends it. */
export const MAX_RECORDING_BYTES = 8 * 1024 * 1024;

/** The first request after a restart also loads the model. */
export const VOICE_TIMEOUT_MS = 120_000;
