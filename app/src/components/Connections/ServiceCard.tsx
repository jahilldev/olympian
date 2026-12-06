import { useState } from 'preact/hooks';
import type { ConnectionChange, ConnectionService, NewAccount, Project } from '../../model';
import { accountLabel } from '../../utility/connections';
import { AccountForm } from './AccountForm';
import { AccountRow } from './AccountRow';

interface ServiceCardProps {
  service: ConnectionService;
  projects: Project[];
  working: boolean;
  onChange: (name: string, change: ConnectionChange) => void;
  onRemove: (name: string) => void;
  /** Resolves true when the account was connected or its sign-in began. */
  onAddAccount: (account: NewAccount) => Promise<boolean>;
}

/** One connected service and the accounts signed in to it. */
export function ServiceCard(props: ServiceCardProps) {
  const { service, projects, working, onChange, onRemove, onAddAccount } = props;
  const [adding, setAdding] = useState(false);

  return (
    <section class="overflow-hidden rounded-xl border border-line bg-surface">
      <header class="flex items-center gap-3 border-b border-line py-3 pr-3 pl-4">
        <div class="min-w-0 flex-1">
          <h2 class="text-[15px] font-medium">{service.name}</h2>
          <p class="truncate text-sm text-muted">{service.url}</p>
        </div>
        {!adding && (
          <button
            type="button"
            class="focus-ring shrink-0 rounded-full border border-line px-3.5 py-1.5 text-sm hover:border-muted disabled:opacity-40"
            disabled={working}
            onClick={() => setAdding(true)}
          >
            Add account
          </button>
        )}
      </header>
      <ul class="divide-y divide-line">
        {service.accounts.map((connection, position) => (
          <AccountRow
            key={connection.name}
            connection={connection}
            label={accountLabel(connection, position)}
            projects={projects}
            working={working}
            onChange={(change) => onChange(connection.name, change)}
            onRemove={() => onRemove(connection.name)}
          />
        ))}
      </ul>
      {adding && (
        <AccountForm
          serviceName={service.name}
          byToken={service.accounts.some((connection) => connection.secured)}
          clientSetup={service.accounts[0]?.clientSetup ?? null}
          working={working}
          onAdd={onAddAccount}
          onCancel={() => setAdding(false)}
        />
      )}
    </section>
  );
}
