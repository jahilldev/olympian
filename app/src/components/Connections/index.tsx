import { useState } from 'preact/hooks';
import { useConnections } from '../../hooks/use-connections';
import { useProjects } from '../../hooks/use-projects';
import { useSignIn } from '../../hooks/use-sign-in';
import { USED_NOWHERE, type ConnectionSuggestion } from '../../model';
import { accountConnectionName, connectionServices } from '../../utility/connections';
import { BackLink } from '../BackLink';
import { ConnectionForm } from './ConnectionForm';
import { ServiceCard } from './ServiceCard';
import { SignInPanel } from './SignInPanel';
import { Suggestions } from './Suggestions';

export function Connections() {
  const { connections, suggestions, error, working, add, change, remove, reload } =
    useConnections();
  const signIn = useSignIn(reload);
  const { projects } = useProjects();
  const [suggestion, setSuggestion] = useState<ConnectionSuggestion | null>(null);

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          Services Olympian can use as tools, each an MCP server at an address. A service can hold
          several accounts, and each account is used only where you say: in the projects you pick,
          or in chats outside any project. Connecting, switching or removing one restarts the
          assistant, which takes a few seconds.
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
        {connectionServices(connections ?? []).map((service) => (
          <ServiceCard
            key={service.url}
            service={service}
            projects={projects}
            working={working || signIn.starting}
            onChange={(name, connectionChange) => void change(name, connectionChange)}
            onRemove={(name) => void remove(name)}
            onAddAccount={({ account, token, client }) => {
              const newAccount = {
                name: accountConnectionName(
                  service.name,
                  account,
                  (connections ?? []).map((connection) => connection.name),
                ),
                url: service.url,
                account,
                askFirst: true,
                usedIn: USED_NOWHERE,
              };

              if (token) {
                return add({ ...newAccount, token });
              }

              return signIn.start(client ? { ...newAccount, client } : newAccount);
            }}
          />
        ))}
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
