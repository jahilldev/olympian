import { createZodDto } from 'nestjs-zod';
import { speechRequestSchema, transcriptSchema, voiceSchema } from './voice.schema.js';

export class VoiceDto extends createZodDto(voiceSchema) {}

export class TranscriptDto extends createZodDto(transcriptSchema) {}

export class SpeechRequestDto extends createZodDto(speechRequestSchema) {}
