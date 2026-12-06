import { Injectable } from '@nestjs/common';
import { ModelConfig } from './model.config.js';
import type { ModelOverview } from './model.model.js';
import { ModelListQuery } from './query/model-list.server.js';
import { ModelSpeedQuery, type ModelSpeed } from './query/model-speed.server.js';
import { ModelStatusQuery } from './query/model-status.server.js';

@Injectable()
export class ModelService {
  constructor(
    private readonly config: ModelConfig,
    private readonly modelList: ModelListQuery,
    private readonly modelStatus: ModelStatusQuery,
    private readonly modelSpeed: ModelSpeedQuery,
  ) {}

  /** How fast the model is writing now and wrote its last reply; null when the server does not say. */
  speed(): Promise<ModelSpeed> {
    return this.modelSpeed.getCurrent();
  }

  /** How many tokens of conversation the model holds. */
  contextTokens(): number {
    return this.config.contextTokens;
  }

  /** How many conversations the model answers at once. */
  slots(): number {
    return this.config.slots;
  }

  /** The models the assistant can answer with, and which are in memory or busy now. */
  async overview(): Promise<ModelOverview> {
    const [offeredIds, loadedModels] = await Promise.all([
      this.modelList.getOffered(),
      this.modelStatus.getLoaded(),
    ]);

    return {
      reachable: offeredIds !== null,
      default: this.config.defaultModel,
      contextTokens: this.config.contextTokens,
      models: (offeredIds ?? []).map((id) => {
        const loadedModel = loadedModels.find((loaded) => loaded.id === id);

        return { id, loaded: loadedModel !== undefined, busy: loadedModel?.busy ?? false };
      }),
    };
  }
}
