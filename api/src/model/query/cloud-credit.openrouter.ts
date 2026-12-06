import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { CLOUD_TIMEOUT_MS, OPENROUTER_URL } from '../model.model.js';
import { openRouterCreditsSchema } from '../model.schema.js';

@Injectable()
export class CloudCreditQuery {
  /** The credit left on the key's account in US dollars, or null when OpenRouter does not say. */
  async getRemaining(key: string) {
    const runQuery = async () => {
      const response = await globalThis.fetch(`${OPENROUTER_URL}/credits`, {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(CLOUD_TIMEOUT_MS),
      });

      return this.normaliseResponse(response.ok ? await response.json() : null);
    };

    return runQuery().catch(() => null);
  }

  private normaliseResponse(body: unknown) {
    const [credits] = parseSchema(openRouterCreditsSchema, body);
    const bought = credits?.data.total_credits;

    if (bought === null || bought === undefined) {
      return null;
    }

    return Math.round((bought - (credits?.data.total_usage ?? 0)) * 100) / 100;
  }
}
