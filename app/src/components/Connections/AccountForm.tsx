import { useState } from 'preact/hooks';
import type { Connection, NewAccount } from '../../model';
import { CheckOption } from '../CheckOption';
import { OwnClientFields } from './OwnClientFields';

interface AccountFormProps {
  serviceName: string;
  /** Whether the service's accounts are connected with a token, which a new one then needs too. */
  byToken: boolean;
  /** Where a sign-in client for the service is made; null when its accounts need none. */
  clientSetup: Connection['clientSetup'];
  working: boolean;
  /** Resolves true when the account was connected or its sign-in began, which closes the form. */
  onAdd: (account: NewAccount) => Promise<boolean>;
  onCancel: () => void;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[15px] placeholder:text-muted';

/** Another account of a service that is already connected: a name for it, then its sign-in. */
export function AccountForm(props: AccountFormProps) {
  const { serviceName, byToken, clientSetup, working, onAdd, onCancel } = props;
  const [account, setAccount] = useState('');
  const [token, setToken] = useState('');
  const [ownClient, setOwnClient] = useState(false);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const clientMissing = ownClient && !(clientId.trim() && clientSecret.trim());

  return (
    <form
      class="flex flex-col gap-3 border-t border-line p-4"
      onSubmit={async (event) => {
        event.preventDefault();

        const added = await onAdd({
          account: account.trim(),
          token: token.trim() || null,
          client: ownClient ? { id: clientId.trim(), secret: clientSecret.trim() } : null,
        });

        if (added) {
          onCancel();
        }
      }}
    >
      <input
        class={FIELD_CLASS}
        placeholder="Whose account, such as Business"
        aria-label={`A name for the new ${serviceName} account`}
        maxLength={40}
        required
        autoFocus
        value={account}
        onInput={(event) => setAccount(event.currentTarget.value)}
      />
      {byToken && (
        <input
          class={FIELD_CLASS}
          type="password"
          placeholder="Its token"
          aria-label="Token"
          autoComplete="off"
          required
          value={token}
          onInput={(event) => setToken(event.currentTarget.value)}
        />
      )}
      {clientSetup && (
        <CheckOption
          title="This account needs a client of its own"
          description="For an account other than the one that made the first client, such as a work account."
          checked={ownClient}
          onToggle={() => setOwnClient(!ownClient)}
        />
      )}
      {clientSetup && ownClient && (
        <OwnClientFields
          client={clientSetup}
          clientId={clientId}
          clientSecret={clientSecret}
          onClientId={setClientId}
          onClientSecret={setClientSecret}
        />
      )}
      <p class="text-xs text-muted">
        {byToken
          ? 'It is used nowhere until you choose where.'
          : 'The sign-in page opens next: sign in there as this account. It is used nowhere until you choose where.'}
      </p>
      <div class="flex gap-2">
        <button
          type="submit"
          class="focus-ring rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition-opacity disabled:opacity-40"
          disabled={working || !account.trim() || (byToken && !token.trim()) || clientMissing}
        >
          {byToken ? 'Connect' : 'Sign in'}
        </button>
        <button
          type="button"
          class="focus-ring rounded-full px-4 py-2 text-sm text-muted hover:text-ink"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
