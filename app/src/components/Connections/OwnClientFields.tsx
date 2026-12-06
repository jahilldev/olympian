import type { ConnectionSuggestion } from '../../model';

interface OwnClientFieldsProps {
  client: NonNullable<ConnectionSuggestion['client']>;
  clientId: string;
  clientSecret: string;
  onClientId: (clientId: string) => void;
  onClientSecret: (clientSecret: string) => void;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[15px] placeholder:text-muted';

/**
 * The one-time setup for a service that will not register an assistant by itself: the person
 * makes a sign-in client on the service's own page and brings back its ID and secret.
 */
export function OwnClientFields(props: OwnClientFieldsProps) {
  const { client } = props;

  return (
    <div class="flex flex-col gap-3 rounded-xl border border-line bg-canvas/50 p-3.5">
      <p class="text-sm font-medium">One-time setup</p>
      <ol class="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-muted">
        <li>
          <a href={client.setupUrl} target="_blank" rel="noreferrer" class="text-accent">
            Open the setup page
          </a>{' '}
          and choose or make a project.
        </li>
        <li>
          Give it any name, and add this as the redirect address:
          <code class="mt-1 block rounded-md bg-raised px-2 py-1 text-xs break-all text-ink select-all">
            {client.redirectUri}
          </code>
        </li>
        <li>Leave “Use this client for an AI-powered agent” ticked, and continue.</li>
        <li>Copy the Client ID and the Client secret it shows into the boxes below.</li>
      </ol>
      <p class="text-xs text-muted">
        The same ID and secret work for every service that shares this setup page.
      </p>
      <input
        class={FIELD_CLASS}
        placeholder="Client ID"
        aria-label="Client ID"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        value={props.clientId}
        onInput={(event) => props.onClientId(event.currentTarget.value)}
      />
      <input
        class={FIELD_CLASS}
        type="password"
        placeholder="Client secret"
        aria-label="Client secret"
        autoComplete="off"
        value={props.clientSecret}
        onInput={(event) => props.onClientSecret(event.currentTarget.value)}
      />
    </div>
  );
}
