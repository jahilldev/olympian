import { BadGatewayException, Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { ModelConfig } from '../../model/model.config.js';
import { VoiceConfig } from '../voice.config.js';
import { VOICE_TIMEOUT_MS, type Recording } from '../voice.model.js';
import { serverTranscriptSchema } from '../voice.schema.js';

@Injectable()
export class TranscriptionQuery {
  constructor(
    private readonly modelConfig: ModelConfig,
    private readonly voiceConfig: VoiceConfig,
  ) {}

  /**
   * The words spoken in a recording.
   *
   * @throws BadGatewayException when the model server does not transcribe it.
   */
  async fromRecording(recording: Recording) {
    const form = new FormData();

    form.set('model', this.voiceConfig.transcriptionModel);
    form.set(
      'file',
      new Blob([new Uint8Array(recording.buffer)], { type: recording.mimetype }),
      recording.originalname,
    );

    const response = await globalThis
      .fetch(`${this.modelConfig.url}/audio/transcriptions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.modelConfig.key}` },
        body: form,
        signal: AbortSignal.timeout(VOICE_TIMEOUT_MS),
      })
      .catch(() => null);

    if (!response?.ok) {
      throw new BadGatewayException('The model server could not transcribe that');
    }

    return this.normaliseResponse(await response.json());
  }

  private normaliseResponse(body: unknown) {
    const [transcript] = parseSchema(serverTranscriptSchema, body);

    return (transcript?.text ?? '').replace(/\s+/g, ' ').trim();
  }
}
