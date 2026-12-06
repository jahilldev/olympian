import { useState } from 'preact/hooks';
import { useConnections } from '../../hooks/use-connections';
import { useSignIn } from '../../hooks/use-sign-in';
import type { ConnectionSuggestion } from '../../model';
import { BackLink } from '../BackLink';
import { ConnectionForm } from './ConnectionForm';
import { ConnectionRow } from './ConnectionRow';
import { SignInPanel } from './SignInPanel';
import { Suggestions } from './Suggestions';

export function Connections() {
  const { connections, suggestions, error, working, add, change, remove, reload } =
    useConnections();
  const signIn = useSignIn(reload);
  const [suggestion, setSuggestion] = useState<ConnectionSuggestion | null>(null);

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          Services Achilles can use as tools, each an MCP server at an address. Connecting,
          switching or removing one restarts the assistant, which takes a few seconds.
        </p>
        {error && <p class="text-sm text-danger">{error}</p>}
        {signIn.error && <p class="text-sm text-danger">{signIn.error}</p>}
        {signIn.signIn && (
          <SignInPanel
            signIn={signIn.signIn}
            onRedirect={(url) => void signIn.sendRedirect(url)}
            onClose={() => void signIn.close()}
          />
        )}
        {connections && connections.length > 0 && (
          <ul class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {connections.map((connection) => (
              <ConnectionRow
                key={connection.name}
                connection={connection}
                working={working}
                onChange={(connectionChange) => void change(connection.name, connectionChange)}
                onRemove={() => void remove(connection.name)}
              />
            ))}
          </ul>
        )}
        <ConnectionForm
          key={suggestion?.name ?? ''}
          working={working || signIn.starting}
          suggestion={suggestion}
          onSignIn={async (service) => {
            const began = await signIn.start(service);

            if (began) {
              setSuggestion(null);
            }

            return began;
          }}
          onAdd={async (connection) => {
            const connected = await add(connection);

            if (connected) {
              setSuggestion(null);
            }

            return connected;
          }}
        />
        {suggestions.length > 0 && (
          <Suggestions
            suggestions={suggestions}
            chosenName={suggestion?.name ?? null}
            onChoose={setSuggestion}
          />
        )}
      </div>
    </div>
  );
}
