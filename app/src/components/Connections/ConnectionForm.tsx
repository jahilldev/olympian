import { useState } from 'preact/hooks';
import type { ConnectionInput, ConnectionSuggestion } from '../../model';

interface ConnectionFormProps {
  working: boolean;
  /** A suggested service to start from; the form is remounted when it changes. */
  suggestion: ConnectionSuggestion | null;
  /** Resolves true when the service was connected, which clears the form. */
  onAdd: (connection: ConnectionInput) => Promise<boolean>;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[15px] placeholder:text-muted';

export function ConnectionForm({ working, suggestion, onAdd }: ConnectionFormProps) {
  const [name, setName] = useState(suggestion?.name ?? '');
  const [url, setUrl] = useState(suggestion?.url ?? '');
  const [token, setToken] = useState('');
  const [askFirst, setAskFirst] = useState(true);

  return (
    <form
      class="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4"
      onSubmit={async (event) => {
        event.preventDefault();

        const connected = await onAdd({
          name: name.trim(),
          url: url.trim(),
          askFirst,
          ...(token.trim() && { token: token.trim() }),
        });

        if (connected) {
          setName('');
          setUrl('');
          setToken('');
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
        type="password"
        placeholder={suggestion?.tokenHint ?? 'Token, if it needs one'}
        aria-label="Token"
        autoComplete="off"
        value={token}
        onInput={(event) => setToken(event.currentTarget.value)}
      />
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
        disabled={working || !name.trim() || !url.trim()}
      >
        {working ? 'Connecting' : 'Connect'}
      </button>
    </form>
  );
}
