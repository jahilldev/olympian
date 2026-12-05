import { Injectable } from '@nestjs/common';
import { ModelConfig } from './model.config.js';
import type { ModelOverview } from './model.model.js';
import { ModelListQuery } from './query/model-list.server.js';
import { ModelStatusQuery } from './query/model-status.server.js';

@Injectable()
export class ModelService {
  constructor(
    private readonly config: ModelConfig,
    private readonly modelList: ModelListQuery,
    private readonly modelStatus: ModelStatusQuery,
  ) {}

  /** The models the assistant can answer with, and which are in memory or busy now. */
  async overview(): Promise<ModelOverview> {
    const [offeredIds, loadedModels] = await Promise.all([
      this.modelList.getOffered(),
      this.modelStatus.getLoaded(),
    ]);

    return {
      reachable: offeredIds !== null,
      default: this.config.defaultModel,
      models: (offeredIds ?? []).map((id) => {
        const loadedModel = loadedModels.find((loaded) => loaded.id === id);

        return { id, loaded: loadedModel !== undefined, busy: loadedModel?.busy ?? false };
      }),
    };
  }
}
