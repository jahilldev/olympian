import { useState } from 'preact/hooks';
import type { SignIn } from '../../model';
import { Icon } from '../Icon';

interface SignInPanelProps {
  signIn: SignIn;
  onRedirect: (url: string) => void;
  onClose: () => void;
}

const FIELD_CLASS =
  'focus-ring w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-[15px] placeholder:text-muted';

/** A sign-in from its start to its end: the page to open, then how it went. */
export function SignInPanel({ signIn, onRedirect, onClose }: SignInPanelProps) {
  const [redirectUrl, setRedirectUrl] = useState('');

  if (signIn.status === 'approved') {
    return (
      <section class="flex items-center gap-3 rounded-xl border border-line bg-surface p-4">
        <Icon name="check" class="size-5 shrink-0 text-accent" />
        <p class="min-w-0 flex-1 text-[15px]">Connected to {signIn.name}.</p>
        <button
          type="button"
          class="focus-ring text-sm text-muted hover:text-ink"
          onClick={onClose}
        >
          Done
        </button>
      </section>
    );
  }

  if (signIn.status === 'failed') {
    return (
      <section class="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
        <p class="text-[15px] font-medium">The sign-in to {signIn.name} did not finish</p>
        <p class="text-sm text-danger">{signIn.error}</p>
        <button
          type="button"
          class="focus-ring self-start text-sm text-muted hover:text-ink"
          onClick={onClose}
        >
          Close
        </button>
      </section>
    );
  }

  return (
    <section class="flex flex-col gap-3 rounded-xl border border-accent bg-surface p-4">
      <h2 class="text-[15px] font-medium">Sign in to {signIn.name}</h2>
      {signIn.authUrl ? (
        <a
          href={signIn.authUrl}
          target="_blank"
          rel="noreferrer"
          class="focus-ring self-start rounded-full bg-accent px-5 py-2 text-sm font-medium text-white"
        >
          Open its sign-in page
        </a>
      ) : (
        <p class="text-sm text-muted">Finishing with the sign-in already kept.</p>
      )}
      <p class="text-sm text-muted">
        Allow it there, then come back: this page notices by itself. On a phone the last page will
        not load, because it is sent to the computer Achilles runs on. Copy that page's address and
        paste it here.
      </p>
      <form
        class="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onRedirect(redirectUrl.trim());
          setRedirectUrl('');
        }}
      >
        <input
          class={FIELD_CLASS}
          placeholder="http://127.0.0.1…/callback?code=…"
          aria-label="The address of the page that did not load"
          autoCapitalize="off"
          autoCorrect="off"
          value={redirectUrl}
          onInput={(event) => setRedirectUrl(event.currentTarget.value)}
        />
        <button
          type="submit"
          class="focus-ring shrink-0 rounded-full border border-line px-4 py-2 text-sm text-muted hover:text-ink disabled:opacity-40"
          disabled={!redirectUrl.trim()}
        >
          Finish
        </button>
      </form>
      <button
        type="button"
        class="focus-ring self-start text-sm text-muted hover:text-ink"
        onClick={onClose}
      >
        Cancel
      </button>
    </section>
  );
}
