import type { Connection, ConnectionChange } from '../../model';
import { Icon } from '../Icon';
import { Switch } from '../Switch';

interface ConnectionRowProps {
  connection: Connection;
  working: boolean;
  onChange: (change: ConnectionChange) => void;
  onRemove: () => void;
}

export function ConnectionRow({ connection, working, onChange, onRemove }: ConnectionRowProps) {
  return (
    <li class="flex flex-col gap-2 py-3 pr-3 pl-4">
      <div class="flex items-center gap-3">
        <div class="min-w-0 flex-1">
          <p class="text-[15px] font-medium">{connection.name}</p>
          <p class="truncate text-sm text-muted">
            {connection.url}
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
    </li>
  );
}
