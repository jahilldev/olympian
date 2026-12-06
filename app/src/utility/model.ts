import type { CloudModel, ModelOverview } from '../model';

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

  const cloud = cloudModel(overview, activeModel);

  if (cloud) {
    return `${cloud.name} · OpenRouter`;
  }

  const model = overview.models.find((offered) => offered.id === activeModel);

  return model ? `${model.id} · ${modelState(model)}` : (activeModel ?? 'No model set');
}

/** The shortlisted cloud model with this id, when a key is saved to reach it; else null. */
export function cloudModel(
  overview: ModelOverview | null,
  modelId: string | null,
): CloudModel | null {
  if (!overview?.cloud.connected) {
    return null;
  }

  return overview.cloud.models.find((model) => model.id === modelId) ?? null;
}

/** The cloud models there are to choose: the shortlist, and none without a key. */
export function cloudChoices(overview: ModelOverview | null): CloudModel[] {
  return overview?.cloud.connected ? overview.cloud.models : [];
}

/** A model's name as a person reads it: a cloud model's own name, a local model's id. */
export function modelLabel(overview: ModelOverview | null, modelId: string | null): string {
  return cloudModel(overview, modelId)?.name ?? modelId ?? 'Default';
}

/** "$3 in · $15 out per million tokens", or "Free". */
export function cloudPriceLine(model: CloudModel): string {
  if (model.inputPrice === 0 && model.outputPrice === 0) {
    return 'Free';
  }

  return `$${model.inputPrice} in · $${model.outputPrice} out per million tokens`;
}

/** "200k context": how much conversation a cloud model holds, rounded to thousands. */
export function contextLine(model: CloudModel): string {
  return `${Math.round(model.contextTokens / 1000).toLocaleString('en')}k context`;
}

/** What a reply cost, to the nearest tenth of a cent: "$0.012", or "under $0.001". */
export function costLine(cost: number): string {
  return cost < 0.001 ? 'under $0.001' : `$${cost.toFixed(3)}`;
}

/**
 * What a reply that has not started is waiting on: the model being loaded, when the one that
 * answers is not in memory, else the model working.
 */
export function waitingLabel(overview: ModelOverview | null, activeModel: string | null): string {
  const model = overview?.models.find((offered) => offered.id === activeModel);

  return model && !model.loaded ? `Loading ${model.id}` : 'Working';
}
