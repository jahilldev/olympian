import type { Connection, ConnectionChange, Project } from '../../model';
import { CheckOption } from '../CheckOption';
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
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.currentTarget.blur();
              }
            }}
            // Saved on leaving the field: saving disables the row, which would end the typing
            // after each letter.
            onBlur={(event) => {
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
      <CheckOption
        title="Ask me before it changes anything"
        description="You approve each action that sends, edits or deletes something."
        checked={connection.askFirst}
        disabled={working}
        onToggle={() => onChange({ askFirst: !connection.askFirst })}
      />
      <CheckOption
        title="Read without asking"
        description="Answers the service’s own read confirmations for you, so a scheduled task can read unattended."
        checked={connection.readsUnasked}
        disabled={working}
        onToggle={() => onChange({ readsUnasked: !connection.readsUnasked })}
      />
    </li>
  );
}
