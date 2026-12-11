import { CLOUD_MODELS_LABEL, LOCAL_MODELS_LABEL, type ModelChoice } from '../../model';
import { cloudChoices, cloudPriceLine, modelState } from '../../utility/model';
import { BackLink } from '../BackLink';
import { CloudModels } from './CloudModels';
import { EarlierThinking } from './EarlierThinking';
import { ModelRow } from './ModelRow';

interface ModelsProps {
  choice: ModelChoice;
  /** Has the models read again after the key or the shortlist changed. */
  onChanged: () => void;
}

const HEADING_CLASS = 'text-xs font-medium tracking-wide text-muted uppercase';

const LIST_CLASS =
  'divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface empty:hidden';

/**
 * The model that answers messages from this device, chosen from two groups kept apart: the ones
 * on this machine and the cloud shortlist. Below them, OpenRouter's key and catalogue.
 */
export function Models({ choice, onChanged }: ModelsProps) {
  const { overview, activeModel, onChoose } = choice;
  const cloudModels = cloudChoices(overview);

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          The model that answers messages sent from this device. A local one that is not loaded is
          loaded when first used, so that reply takes longer to start.
        </p>
        <div class="flex flex-col gap-4" role="radiogroup" aria-label="Model">
          <section class="flex flex-col gap-2">
            <h2 class={HEADING_CLASS}>{LOCAL_MODELS_LABEL}</h2>
            {overview?.reachable === false && (
              <p class="text-sm text-danger">The model server is not answering.</p>
            )}
            <ul class={LIST_CLASS}>
              {(overview?.models ?? []).map((model) => (
                <ModelRow
                  key={model.id}
                  label={model.id}
                  detail={`${modelState(model)}${model.id === overview?.default ? ' · Default' : ''}`}
                  cloud={false}
                  chosen={model.id === activeModel}
                  onChoose={() => onChoose(model.id)}
                />
              ))}
            </ul>
          </section>
          <section class="flex flex-col gap-2">
            <h2 class={HEADING_CLASS}>{CLOUD_MODELS_LABEL}</h2>
            <ul class={LIST_CLASS}>
              {cloudModels.map((model) => (
                <ModelRow
                  key={model.id}
                  label={model.name}
                  detail={cloudPriceLine(model)}
                  cloud
                  chosen={model.id === activeModel}
                  onChoose={() => onChoose(model.id)}
                />
              ))}
            </ul>
          </section>
        </div>
        <EarlierThinking />
        {overview && <CloudModels cloud={overview.cloud} onChanged={onChanged} />}
      </div>
    </div>
  );
}
