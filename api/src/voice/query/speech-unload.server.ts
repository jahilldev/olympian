import { Injectable } from '@nestjs/common';
import { ModelConfig } from '../../model/model.config.js';
import { VoiceConfig } from '../voice.config.js';
import { VOICE_TIMEOUT_MS } from '../voice.model.js';

@Injectable()
export class SpeechUnloadMutation {
  constructor(
    private readonly modelConfig: ModelConfig,
    private readonly voiceConfig: VoiceConfig,
  ) {}

  /**
   * Asks the model server to let go of the speech model; it loads again by itself the next time
   * it is asked to speak. Resolves whether it was unloaded: a server without the route, or with
   * the model already gone, answers no.
   */
  async unload() {
    const response = await globalThis
      .fetch(`${this.modelConfig.url}/unload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.modelConfig.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ model_name: this.voiceConfig.speechModel }),
        signal: AbortSignal.timeout(VOICE_TIMEOUT_MS),
      })
      .catch(() => null);

    return this.normaliseResponse(response);
  }

  private normaliseResponse(response: Response | null) {
    return response?.ok ?? false;
  }
}
