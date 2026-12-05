import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEFAULT_SPEECH_VOICE } from './voice.model.js';

@Injectable()
export class VoiceConfig {
  constructor(private readonly config: ConfigService) {}

  /** The model server's speech-to-text model; empty leaves dictation to the phone. */
  get transcriptionModel(): string {
    return this.config.get<string>('VOICE_TRANSCRIPTION_MODEL') ?? '';
  }

  /** The model server's text-to-speech model; empty leaves reading aloud to the phone. */
  get speechModel(): string {
    return this.config.get<string>('VOICE_SPEECH_MODEL') ?? '';
  }

  get speechVoice(): string {
    return this.config.get<string>('VOICE_SPEECH_VOICE') || DEFAULT_SPEECH_VOICE;
  }
}
