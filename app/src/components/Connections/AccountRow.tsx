import type { Connection, ConnectionChange, Project } from '../../model';
import { Icon } from '../Icon';
import { Switch } from '../Switch';
import { UsedIn } from './UsedIn';

interface AccountRowProps {
  connection: Connection;
  /** What the account is called when the person has not named it. */
  label: string;
  projects: Project[];
  working: boolean;
  onChange: (change: ConnectionChange) => void;
  onRemove: () => void;
}

export function AccountRow(props: AccountRowProps) {
  const { connection, label, projects, working, onChange, onRemove } = props;

  return (
    <li class="flex flex-col gap-2.5 py-3 pr-3 pl-4">
      <div class="flex items-center gap-3">
        <div class="min-w-0 flex-1">
          <input
            class="focus-ring w-full rounded-md bg-transparent text-[15px] font-medium placeholder:text-ink"
            aria-label={`What ${connection.name} is called`}
            placeholder={label}
            maxLength={40}
            value={connection.account ?? ''}
            disabled={working}
            onChange={(event) => {
              const account = event.currentTarget.value.trim() || null;

              if (account !== connection.account) {
                onChange({ account });
              }
            }}
          />
          <p class="truncate text-xs text-muted">
            Known to the assistant as {connection.name}
            {connection.secured && ' · with a token'}
          </p>
        </div>
        <button
          type="button"
          class="focus-ring shrink-0 rounded-md p-2 text-muted hover:text-danger disabled:opacity-40"
          aria-label={`Remove ${connection.name}`}
          disabled={working}
          onClick={onRemove}
        >
          <Icon name="trash" class="size-4" />
        </button>
        <Switch
          label={`Use ${connection.name}`}
          on={connection.enabled}
          disabled={working}
          onToggle={() => onChange({ enabled: !connection.enabled })}
        />
      </div>
      <UsedIn
        usedIn={connection.usedIn}
        projects={projects}
        working={working}
        onChange={(usedIn) => onChange({ usedIn })}
      />
      <label class="flex items-center gap-2.5 text-sm text-muted">
        <input
          type="checkbox"
          class="size-4 accent-accent"
          checked={connection.askFirst}
          disabled={working}
          onChange={(event) => onChange({ askFirst: event.currentTarget.checked })}
        />
        Ask me before it changes anything
      </label>
      <label class="flex items-start gap-2.5 text-sm text-muted">
        <input
          type="checkbox"
          class="mt-0.5 size-4 accent-accent"
          checked={connection.readsUnasked}
          disabled={working}
          onChange={(event) => onChange({ readsUnasked: event.currentTarget.checked })}
        />
        <span>
          Read without asking
          <span class="block text-xs">
            Some services ask before each thing they read, as Gmail does for mail from outside. With
            this on that is answered yes for you, so a digest or a scheduled task can read
            unattended. It also removes that check against a message written to mislead the
            assistant.
          </span>
        </span>
      </label>
    </li>
  );
}
