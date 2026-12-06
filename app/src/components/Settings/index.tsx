import type { PushState } from '../../model';
import { locationCopy, PUSH_COPY } from './copy';
import { SettingsLink } from './SettingsLink';
import { SettingsToggle } from './SettingsToggle';

interface SettingsProps {
  /** The model in use and what it is doing, in a line. */
  modelSummary: string;
  /** The first thing wrong with the machine or its services, or that all is well. */
  systemSummary: string;
  /** Null while this device's subscription is being read. */
  pushState: PushState | null;
  onEnablePush: () => void;
  onDisablePush: () => void;
  location: { supported: boolean; sharing: boolean; refused: boolean };
  onToggleLocation: () => void;
}

export function Settings(props: SettingsProps) {
  const { modelSummary, systemSummary, pushState, location } = props;
  const pushOn = pushState === 'on';

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-3 py-6">
        <SettingsToggle
          icon="bell"
          title="Notifications"
          description={pushState ? PUSH_COPY[pushState] : 'Checking this device'}
          on={pushOn}
          disabled={pushState !== 'on' && pushState !== 'off'}
          onToggle={pushOn ? props.onDisablePush : props.onEnablePush}
        />
        <SettingsToggle
          icon="location"
          title="Location"
          description={locationCopy(location)}
          on={location.sharing}
          disabled={!location.supported}
          onToggle={props.onToggleLocation}
        />
        <SettingsLink href="/settings/model" icon="chip" title="Model" description={modelSummary} />
        <SettingsLink
          href="/settings/character"
          icon="person"
          title="Character"
          description="How Achilles is told to be"
        />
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
          href="/settings/connections"
          icon="link"
          title="Connections"
          description="Services it can use as tools"
        />
        <SettingsLink
          href="/settings/activity"
          icon="shield"
          title="Activity"
          description="What it did with your services, and what you allowed"
        />
        <SettingsLink
          href="/settings/usage"
          icon="chart"
          title="Usage"
          description="How much the model has read and written"
        />
        <SettingsLink
          href="/settings/system"
          icon="pulse"
          title="System"
          description={systemSummary}
        />
      </div>
    </div>
  );
}
