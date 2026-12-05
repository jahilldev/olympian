import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SpeechQuery } from './query/speech.server.js';
import { TranscriptionQuery } from './query/transcription.server.js';
import { VoiceConfig } from './voice.config.js';
import type { Recording, SpeechInput, Voice } from './voice.model.js';

/** Speech in and out on the model server, so what is said and read never leaves the machine. */
@Injectable()
export class VoiceService {
  constructor(
    private readonly config: VoiceConfig,
    private readonly transcription: TranscriptionQuery,
    private readonly speech: SpeechQuery,
  ) {}

  /** Which of the two the model server does; the app uses the phone's own speech for the rest. */
  available(): Voice {
    return {
      transcription: Boolean(this.config.transcriptionModel),
      speech: Boolean(this.config.speechModel),
    };
  }

  /**
   * @throws NotFoundException when no transcription model is set.
   * @throws BadRequestException when there is no recording.
   */
  async transcribe(recording: Recording | undefined): Promise<string> {
    if (!this.config.transcriptionModel) {
      throw new NotFoundException('No transcription model is set');
    }

    if (!recording) {
      throw new BadRequestException('There is no recording to transcribe');
    }

    return this.transcription.fromRecording(recording);
  }

  /** @throws NotFoundException when no speech model is set. */
  async speak(input: SpeechInput): Promise<Buffer> {
    if (!this.config.speechModel) {
      throw new NotFoundException('No speech model is set');
    }

    return this.speech.ofText(input.text);
  }
}
