import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { ModelConfig } from '../model.config.js';
import { MODEL_SERVER_TIMEOUT_MS } from '../model.model.js';
import { modelStatsSchema } from '../model.schema.js';

@Injectable()
export class ModelSpeedQuery {
  constructor(private readonly config: ModelConfig) {}

  /** How fast the model is writing now and wrote last; null when the server keeps no such figures. */
  async getCurrent() {
    const runQuery = async () => {
      const response = await globalThis.fetch(`${this.config.url}/stats`, {
        headers: { Authorization: `Bearer ${this.config.key}` },
        signal: AbortSignal.timeout(MODEL_SERVER_TIMEOUT_MS),
      });

      return this.normaliseResponse(response.ok ? await response.json() : null);
    };

    return runQuery().catch(() => this.normaliseResponse(null));
  }

  private normaliseResponse(body: unknown) {
    const [stats] = parseSchema(modelStatsSchema, body);

    if (!stats || stats.tokens_per_second == null) {
      return null;
    }

    const generating = (stats.live?.active_requests ?? 0) > 0;

    return {
      generating,
      liveTokensPerSecond: generating ? (stats.live?.estimated_tokens_per_second ?? 0) : 0,
      lastTokensPerSecond: stats.tokens_per_second,
      lastContextTokens: (stats.prompt_tokens ?? 0) + (stats.output_tokens ?? 0),
      lastSecondsToFirstToken: stats.time_to_first_token ?? 0,
    };
  }
}

export type ModelSpeed = ReturnType<ModelSpeedQuery['normaliseResponse']>;
