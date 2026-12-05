import {
  BadRequestException,
  Injectable,
  NotFoundException,
  type OnModuleDestroy,
} from '@nestjs/common';
import { SpeechUnloadMutation } from './query/speech-unload.server.js';
import { SpeechQuery } from './query/speech.server.js';
import { TranscriptionQuery } from './query/transcription.server.js';
import { VoiceConfig } from './voice.config.js';
import {
  SPEECH_IDLE_UNLOAD_MS,
  type Recording,
  type SpeechInput,
  type Voice,
} from './voice.model.js';

/** Speech in and out on the model server, so what is said and read never leaves the machine. */
@Injectable()
export class VoiceService implements OnModuleDestroy {
  private speechIdleTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly config: VoiceConfig,
    private readonly transcription: TranscriptionQuery,
    private readonly speech: SpeechQuery,
    private readonly speechUnload: SpeechUnloadMutation,
  ) {}

  onModuleDestroy(): void {
    if (this.speechIdleTimer) {
      clearTimeout(this.speechIdleTimer);
    }
  }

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

    this.unloadSpeechWhenIdle();

    return this.speech.ofText(input.text);
  }

  /** Starts the wait again each time something is read, so the model goes only once reading has stopped. */
  private unloadSpeechWhenIdle(): void {
    if (this.speechIdleTimer) {
      clearTimeout(this.speechIdleTimer);
    }

    this.speechIdleTimer = setTimeout(() => void this.speechUnload.unload(), SPEECH_IDLE_UNLOAD_MS);
  }
}
