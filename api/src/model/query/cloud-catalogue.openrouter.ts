import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import {
  CLOUD_CATALOGUE_TTL_MS,
  CLOUD_TIMEOUT_MS,
  OPENROUTER_URL,
  TOKENS_PER_PRICE_UNIT,
  TOOLS_PARAMETER,
  type CloudModel,
} from '../model.model.js';
import { openRouterModelsSchema } from '../model.schema.js';

@Injectable()
export class CloudCatalogueQuery {
  private catalogue: { readAt: number; models: CloudModel[] } | null = null;

  /**
   * Every model OpenRouter offers that can call tools, newest first. The list is public, so no
   * key is sent, and it is kept for an hour.
   *
   * @throws Error when OpenRouter does not answer.
   */
  async getToolCapable() {
    if (this.catalogue && Date.now() - this.catalogue.readAt < CLOUD_CATALOGUE_TTL_MS) {
      return this.catalogue.models;
    }

    const response = await globalThis.fetch(`${OPENROUTER_URL}/models`, {
      signal: AbortSignal.timeout(CLOUD_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`OpenRouter answered ${response.status}`);
    }

    this.catalogue = { readAt: Date.now(), models: this.normaliseResponse(await response.json()) };

    return this.catalogue.models;
  }

  private normaliseResponse(body: unknown): CloudModel[] {
    const [list] = parseSchema(openRouterModelsSchema, body);

    return (list?.data ?? [])
      .filter((model) => model.supported_parameters?.includes(TOOLS_PARAMETER))
      .map((model) => ({
        id: model.id,
        name: model.name ?? model.id,
        contextTokens: model.context_length ?? 0,
        inputPrice: this.pricePerMillion(model.pricing?.prompt),
        outputPrice: this.pricePerMillion(model.pricing?.completion),
      }));
  }

  /** OpenRouter prices a single token, as a decimal in text. */
  private pricePerMillion(pricePerToken: string | null | undefined): number {
    const perMillion = Number(pricePerToken ?? 0) * TOKENS_PER_PRICE_UNIT;

    return Number.isFinite(perMillion) ? Math.round(perMillion * 1000) / 1000 : 0;
  }
}
