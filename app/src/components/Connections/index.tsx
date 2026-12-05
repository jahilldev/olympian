import { useConnections } from '../../hooks/use-connections';
import { BackLink } from '../BackLink';
import { Icon } from '../Icon';
import { ConnectionForm } from './ConnectionForm';

export function Connections() {
  const { connections, error, working, add, remove } = useConnections();

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          Services Achilles can use as tools, each an MCP server at an address. Connecting or
          removing one restarts the assistant, which takes a few seconds.
        </p>
        {error && <p class="text-sm text-danger">{error}</p>}
        {connections && connections.length > 0 && (
          <ul class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {connections.map((connection) => (
              <li key={connection.name} class="flex items-center gap-3 py-2 pr-2 pl-4">
                <div class="min-w-0 flex-1 py-1">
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
                  onClick={() => void remove(connection.name)}
                >
                  <Icon name="trash" class="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <ConnectionForm working={working} onAdd={add} />
      </div>
    </div>
  );
}
