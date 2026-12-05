import { BadGatewayException, Injectable } from '@nestjs/common';
import { ModelConfig } from '../../model/model.config.js';
import { VoiceConfig } from '../voice.config.js';
import { SPEECH_FORMAT, VOICE_TIMEOUT_MS } from '../voice.model.js';

@Injectable()
export class SpeechQuery {
  constructor(
    private readonly modelConfig: ModelConfig,
    private readonly voiceConfig: VoiceConfig,
  ) {}

  /**
   * Text read aloud, as MP3.
   *
   * @throws BadGatewayException when the model server does not speak it.
   */
  async ofText(spokenText: string) {
    const response = await globalThis
      .fetch(`${this.modelConfig.url}/audio/speech`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.modelConfig.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.voiceConfig.speechModel,
          voice: this.voiceConfig.speechVoice,
          input: spokenText,
          response_format: SPEECH_FORMAT,
        }),
        signal: AbortSignal.timeout(VOICE_TIMEOUT_MS),
      })
      .catch(() => null);

    if (!response?.ok) {
      throw new BadGatewayException('The model server could not read that aloud');
    }

    return this.normaliseResponse(await response.arrayBuffer());
  }

  private normaliseResponse(audio: ArrayBuffer) {
    return Buffer.from(audio);
  }
}
