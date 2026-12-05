import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { ModelConfig } from '../model.config.js';
import { CHAT_LABEL, MODEL_SERVER_TIMEOUT_MS } from '../model.model.js';
import { modelListSchema } from '../model.schema.js';

@Injectable()
export class ModelListQuery {
  constructor(private readonly config: ModelConfig) {}

  /** The ids of the chat models the server offers, or null when it does not answer. */
  async getOffered() {
    const runQuery = async () => {
      const response = await globalThis.fetch(`${this.config.url}/models`, {
        headers: { Authorization: `Bearer ${this.config.key}` },
        signal: AbortSignal.timeout(MODEL_SERVER_TIMEOUT_MS),
      });

      return this.normaliseResponse(response.ok ? await response.json() : null);
    };

    return runQuery().catch(() => null);
  }

  private normaliseResponse(body: unknown) {
    const [list] = parseSchema(modelListSchema, body);

    return list
      ? list.data
          .filter((model) => !model.labels || model.labels.includes(CHAT_LABEL))
          .map((model) => model.id)
      : null;
  }
}
