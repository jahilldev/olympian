import { useState } from 'preact/hooks';
import {
  USED_NOWHERE,
  type ConnectionInput,
  type ConnectionSuggestion,
  type SignInInput,
} from '../../model';
import { OwnClientFields } from './OwnClientFields';

interface ConnectionFormProps {
  working: boolean;
  /** A suggested service to start from; the form is remounted when it changes. */
  suggestion: ConnectionSuggestion | null;
  /** Resolves true when the service was connected, which clears the form. */
  onAdd: (connection: ConnectionInput) => Promise<boolean>;
  /**
   * Connects a service no token was given for: at once when it needs nothing, else by its
   * sign-in page. Resolves true when that began, which clears the form.
   */
  onSignIn: (signIn: SignInInput) => Promise<boolean>;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[15px] placeholder:text-muted';

function connectLabel(working: boolean, bySignIn: boolean): string {
  if (working) {
    return 'Connecting';
  }

  return bySignIn ? 'Sign in' : 'Connect';
}

export function ConnectionForm({ working, suggestion, onAdd, onSignIn }: ConnectionFormProps) {
  const [name, setName] = useState(suggestion?.name ?? '');
  const [url, setUrl] = useState(suggestion?.url ?? '');
  const [token, setToken] = useState('');
  const [account, setAccount] = useState('');
  const [askFirst, setAskFirst] = useState(true);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const ownClient = suggestion?.client ?? null;
  const clientMissing = Boolean(ownClient) && !(clientId.trim() && clientSecret.trim());
  const bySignIn = suggestion?.signIn ?? false;
  const tokenMissing = Boolean(suggestion?.tokenHint) && !token.trim();

  return (
    <form
      class="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4"
      onSubmit={async (event) => {
        event.preventDefault();

        const service = {
          name: name.trim(),
          url: url.trim(),
          askFirst,
          account: account.trim() || null,
          usedIn: USED_NOWHERE,
          ...(ownClient && { client: { id: clientId.trim(), secret: clientSecret.trim() } }),
        };
        const connected = token.trim()
          ? await onAdd({ ...service, token: token.trim() })
          : await onSignIn(service);

        if (connected) {
          setName('');
          setUrl('');
          setToken('');
          setAccount('');
          setClientSecret('');
        }
      }}
    >
      <h2 class="text-[15px] font-medium">Connect a service</h2>
      <input
        class={FIELD_CLASS}
        placeholder="Name, such as github"
        aria-label="Name"
        autoCapitalize="off"
        autoCorrect="off"
        required
        value={name}
        onInput={(event) => setName(event.currentTarget.value)}
      />
      <input
        class={FIELD_CLASS}
        type="url"
        placeholder="https://example.com/mcp"
        aria-label="Address"
        required
        value={url}
        onInput={(event) => setUrl(event.currentTarget.value)}
      />
      <input
        class={FIELD_CLASS}
        placeholder="Whose account, such as Personal (optional)"
        aria-label="Whose account"
        maxLength={40}
        value={account}
        onInput={(event) => setAccount(event.currentTarget.value)}
      />
      {ownClient && (
        <OwnClientFields
          client={ownClient}
          clientId={clientId}
          clientSecret={clientSecret}
          onClientId={setClientId}
          onClientSecret={setClientSecret}
        />
      )}
      {bySignIn ? (
        <p class="text-sm text-muted">Its own sign-in page opens next.</p>
      ) : (
        <label class="flex flex-col gap-1.5 text-xs text-muted">
          <input
            class={FIELD_CLASS}
            type="password"
            placeholder={suggestion?.tokenHint ?? 'Token, if you were given one'}
            aria-label="Token"
            autoComplete="off"
            value={token}
            onInput={(event) => setToken(event.currentTarget.value)}
          />
          {!suggestion?.tokenHint &&
            'Leave it empty otherwise: if the service wants you to sign in, its sign-in page opens next.'}
        </label>
      )}
      <label class="flex items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          class="mt-0.5 size-4 accent-accent"
          checked={askFirst}
          onChange={(event) => setAskFirst(event.currentTarget.checked)}
        />
        <span>
          Ask me before it changes anything
          <span class="block text-xs text-muted">
            Reading goes ahead; sending, creating or deleting waits for your go-ahead.
          </span>
        </span>
      </label>
      <button
        type="submit"
        class="focus-ring self-start rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition-opacity disabled:opacity-40"
        disabled={working || !name.trim() || !url.trim() || tokenMissing || clientMissing}
      >
        {connectLabel(working, bySignIn)}
      </button>
    </form>
  );
}
