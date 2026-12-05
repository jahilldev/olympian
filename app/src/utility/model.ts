import type { ModelOverview } from '../model';

/** A model's state in a word or two: busy wins over loaded, since a busy model is always loaded. */
export function modelState(model: ModelOverview['models'][number]): string {
  if (model.busy) {
    return 'Answering now';
  }

  return model.loaded ? 'Loaded' : 'Not loaded';
}

/** One line for the settings page: the model in use and what it is doing, or why there is none. */
export function modelSummary(overview: ModelOverview | null, activeModel: string | null): string {
  if (!overview) {
    return 'Checking';
  }

  if (!overview.reachable) {
    return 'The model server is not answering';
  }

  const model = overview.models.find((offered) => offered.id === activeModel);

  return model ? `${model.id} · ${modelState(model)}` : (activeModel ?? 'No model set');
}

/**
 * What a reply that has not started is waiting on: the model being loaded, when the one that
 * answers is not in memory, else the model working.
 */
export function waitingLabel(overview: ModelOverview | null, activeModel: string | null): string {
  const model = overview?.models.find((offered) => offered.id === activeModel);

  return model && !model.loaded ? `Loading ${model.id}` : 'Working';
}
