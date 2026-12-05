import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { ModelConfig } from '../model.config.js';
import { MODEL_SERVER_TIMEOUT_MS } from '../model.model.js';
import { modelStatusSchema } from '../model.schema.js';

@Injectable()
export class ModelStatusQuery {
  constructor(private readonly config: ModelConfig) {}

  /** The models in memory and whether each is answering a request; none when the server does not say. */
  async getLoaded() {
    const runQuery = async () => {
      const response = await globalThis.fetch(`${this.config.url}/health`, {
        headers: { Authorization: `Bearer ${this.config.key}` },
        signal: AbortSignal.timeout(MODEL_SERVER_TIMEOUT_MS),
      });

      return this.normaliseResponse(response.ok ? await response.json() : null);
    };

    return runQuery().catch(() => this.normaliseResponse(null));
  }

  private normaliseResponse(body: unknown) {
    const [status] = parseSchema(modelStatusSchema, body);

    return (status?.all_models_loaded ?? []).map((model) => ({
      id: model.model_name,
      busy: model.is_busy ?? false,
    }));
  }
}
