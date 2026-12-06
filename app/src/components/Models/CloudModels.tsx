import { useCloudModels } from '../../hooks/use-cloud-models';
import type { ModelOverview } from '../../model';
import { Icon } from '../Icon';
import { CloudKey } from './CloudKey';
import { CloudModelRow } from './CloudModelRow';

interface CloudModelsProps {
  cloud: ModelOverview['cloud'];
  /** Has the models read again after a change. */
  onChanged: () => void;
}

const LIST_CLASS =
  'divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface empty:hidden';

/** OpenRouter: the key, the shortlist, and the catalogue searched to add to it. */
export function CloudModels({ cloud, onChanged }: CloudModelsProps) {
  const openRouter = useCloudModels(cloud.connected, onChanged);
  const isShortlisted = (modelId: string) => cloud.models.some((model) => model.id === modelId);
  const toggle = (modelId: string) =>
    void (isShortlisted(modelId) ? openRouter.unlist(modelId) : openRouter.shortlist(modelId));

  return (
    <div class="flex flex-col gap-3">
      <p class="text-sm text-muted">
        Models that run at OpenRouter for work too hard for this machine. A message answered by one
        is sent there, with the chat so far, and is charged to your credit.
      </p>
      <CloudKey
        connected={cloud.connected}
        credit={openRouter.credit}
        saving={openRouter.saving}
        onSave={openRouter.saveKey}
        onRemove={() => void openRouter.removeKey()}
      />
      {openRouter.error && <p class="text-sm text-danger">{openRouter.error}</p>}
      {cloud.connected && (
        <>
          <h3 class="pt-2 text-xs font-medium tracking-wide text-muted uppercase">Shortlist</h3>
          {cloud.models.length === 0 && (
            <p class="text-sm text-muted">
              Nothing shortlisted yet. Search below and shortlist the models you want offered in
              chats, tasks, watches and flows.
            </p>
          )}
          <ul class={LIST_CLASS}>
            {cloud.models.map((model) => (
              <CloudModelRow
                key={model.id}
                model={model}
                shortlisted
                onToggle={() => toggle(model.id)}
              />
            ))}
          </ul>
          <label class="relative mt-2 block">
            <Icon
              name="search"
              class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            />
            <input
              class="focus-ring w-full rounded-xl border border-line bg-surface py-2.5 pr-3.5 pl-10 text-[15px] placeholder:text-muted"
              type="search"
              value={openRouter.query}
              placeholder="Search OpenRouter's models"
              aria-label="Search OpenRouter's models"
              onInput={(event) => openRouter.setQuery(event.currentTarget.value)}
            />
          </label>
          {openRouter.results?.length === 0 && (
            <p class="text-sm text-muted">No model that can use tools matches that.</p>
          )}
          <ul class={LIST_CLASS}>
            {(openRouter.results ?? []).map((model) => (
              <CloudModelRow
                key={model.id}
                model={model}
                shortlisted={isShortlisted(model.id)}
                onToggle={() => toggle(model.id)}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
