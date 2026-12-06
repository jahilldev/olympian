import { CLOUD_MODELS_LABEL, LOCAL_MODELS_LABEL, type ModelOverview } from '../../model';
import { cloudChoices } from '../../utility/model';

interface ModelSelectProps {
  /** Null while the model server is being asked. */
  overview: ModelOverview | null;
  /** The model chosen; null for the default. */
  modelId: string | null;
  onChange: (modelId: string | null) => void;
  /** What choosing no model means here, when it is not the default model. */
  noneLabel?: string;
  label?: string;
}

/**
 * The model that does a piece of work, chosen from two groups that are never mixed: the models
 * on this machine, and the cloud shortlist. A model chosen earlier that is no longer offered
 * stays in the list, so opening the form does not change it.
 */
export function ModelSelect(props: ModelSelectProps) {
  const { overview, modelId, onChange, noneLabel, label = 'Model' } = props;
  const localIds = (overview?.models ?? []).map((model) => model.id);
  const cloudModels = cloudChoices(overview);
  const offered =
    modelId === null ||
    localIds.includes(modelId) ||
    cloudModels.some((model) => model.id === modelId);

  return (
    <select
      class="focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px]"
      aria-label={label}
      value={modelId ?? ''}
      onChange={(event) => onChange(event.currentTarget.value || null)}
    >
      <option value="">{noneLabel ?? `Default${overview ? ` · ${overview.default}` : ''}`}</option>
      {!offered && modelId && <option value={modelId}>{modelId} · no longer offered</option>}
      <optgroup label={LOCAL_MODELS_LABEL}>
        {localIds.map((localId) => (
          <option key={localId} value={localId}>
            {localId}
          </option>
        ))}
      </optgroup>
      {cloudModels.length > 0 && (
        <optgroup label={CLOUD_MODELS_LABEL}>
          {cloudModels.map((model) => (
            <option key={model.id} value={model.id}>
              {model.name}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
