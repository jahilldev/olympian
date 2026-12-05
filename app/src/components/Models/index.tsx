import type { ModelOverview } from '../../model';
import { BackLink } from '../BackLink';
import { ModelRow } from './ModelRow';

interface ModelsProps {
  /** Null while the model server is being asked. */
  overview: ModelOverview | null;
  activeModel: string | null;
  onChoose: (modelId: string) => void;
}

export function Models({ overview, activeModel, onChoose }: ModelsProps) {
  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          The model that answers messages sent from this device. One that is not loaded is loaded
          when first used, so that reply takes longer to start.
        </p>
        {overview?.reachable === false && (
          <p class="text-sm text-danger">The model server is not answering.</p>
        )}
        <ul
          class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface empty:hidden"
          role="radiogroup"
          aria-label="Model"
        >
          {(overview?.models ?? []).map((model) => (
            <ModelRow
              key={model.id}
              model={model}
              isDefault={model.id === overview?.default}
              chosen={model.id === activeModel}
              onChoose={() => onChoose(model.id)}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
