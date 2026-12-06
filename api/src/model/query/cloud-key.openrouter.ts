import { Injectable } from '@nestjs/common';
import { CLOUD_TIMEOUT_MS, OPENROUTER_URL } from '../model.model.js';

@Injectable()
export class CloudKeyQuery {
  /**
   * Whether OpenRouter takes the key as one of its own.
   *
   * @throws Error when OpenRouter does not answer, which says nothing about the key.
   */
  async isAccepted(key: string) {
    const response = await globalThis.fetch(`${OPENROUTER_URL}/key`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(CLOUD_TIMEOUT_MS),
    });

    return this.normaliseResponse(response.status);
  }

  private normaliseResponse(status: number) {
    if (status >= 500) {
      throw new Error(`OpenRouter answered ${status}`);
    }

    return status === 200;
  }
}
