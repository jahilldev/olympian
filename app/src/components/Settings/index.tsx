import type { PushState } from '../../model';
import { SettingsLink } from './SettingsLink';
import { Icon } from '../Icon';
import { PUSH_COPY } from './copy';

interface SettingsProps {
  reachable: boolean | null;
  /** The model in use and what it is doing, in a line. */
  modelSummary: string;
  /** Null while this device's subscription is being read. */
  pushState: PushState | null;
  onEnablePush: () => void;
  onDisablePush: () => void;
}

export function Settings(props: SettingsProps) {
  const { reachable, modelSummary, pushState, onEnablePush, onDisablePush } = props;
  const pushOn = pushState === 'on';
  const canToggle = pushState === 'on' || pushState === 'off';

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-3 py-6">
        <section class="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
          <Icon name="bell" class="size-5 shrink-0 text-muted" />
          <div class="min-w-0 flex-1">
            <p class="text-[15px] font-medium">Notifications</p>
            <p class="text-sm text-muted">
              {pushState ? PUSH_COPY[pushState] : 'Checking this device'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pushOn}
            aria-label="Notifications"
            disabled={!canToggle}
            class={`focus-ring relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${
              pushOn ? 'bg-accent' : 'bg-line'
            }`}
            onClick={pushOn ? onDisablePush : onEnablePush}
          >
            <span
              class={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${
                pushOn ? 'translate-x-5' : ''
              }`}
            />
          </button>
        </section>
        <SettingsLink href="/settings/model" icon="chip" title="Model" description={modelSummary} />
        <SettingsLink
          href="/settings/memory"
          icon="book"
          title="Memory"
          description="What Achilles remembers between chats"
        />
        <SettingsLink
          href="/settings/skills"
          icon="bolt"
          title="Skills"
          description="Know-how it can load for a task"
        />
        <SettingsLink
          href="/settings/usage"
          icon="chart"
          title="Usage"
          description="How much the model has read and written"
        />
        <section class="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
          <Icon name="chat" class="size-5 shrink-0 text-muted" />
          <div class="min-w-0 flex-1">
            <p class="text-[15px] font-medium">Assistant</p>
            <p class="text-sm text-muted">
              {reachable === null && 'Checking'}
              {reachable === true && 'Online and ready'}
              {reachable === false && 'Offline: the Hermes gateway is not answering'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
