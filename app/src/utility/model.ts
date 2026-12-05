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
