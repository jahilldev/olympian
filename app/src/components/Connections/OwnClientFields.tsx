import { useState } from 'preact/hooks';
import type { ConnectionSuggestion } from '../../model';
import { CheckOption } from '../CheckOption';
import { ClientSetupSteps } from './ClientSetupSteps';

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
  const [severalAccounts, setSeveralAccounts] = useState(false);

  return (
    <div class="flex flex-col gap-3 rounded-xl border border-line bg-canvas/50 p-3.5">
      <p class="text-sm font-medium">One-time setup</p>
      <CheckOption
        title="More than one account will sign in"
        description="A longer setup, for a client every account you add can use. The short one only takes the account that made it."
        checked={severalAccounts}
        onToggle={() => setSeveralAccounts(!severalAccounts)}
      />
      <ClientSetupSteps steps={severalAccounts ? client.severalAccounts : client.singleAccount} />
      <p class="text-xs text-muted">
        The same ID and secret work for every service that shares this setup.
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
