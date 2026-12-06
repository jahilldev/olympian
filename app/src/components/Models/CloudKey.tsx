import { useState } from 'preact/hooks';
import { Icon } from '../Icon';

interface CloudKeyProps {
  connected: boolean;
  /** US dollars left at OpenRouter; null when it is not known. */
  credit: number | null;
  saving: boolean;
  onSave: (key: string) => Promise<boolean>;
  onRemove: () => void;
}

/** The OpenRouter key: a field to save one, or the credit left and the way to remove it. */
export function CloudKey({ connected, credit, saving, onSave, onRemove }: CloudKeyProps) {
  const [key, setKey] = useState('');

  if (connected) {
    return (
      <div class="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
        <Icon name="check" class="size-4 shrink-0 text-ok" />
        <p class="min-w-0 flex-1 text-sm">
          Key saved
          {credit !== null && <span class="text-muted"> · ${credit.toFixed(2)} credit left</span>}
        </p>
        <button
          type="button"
          class="focus-ring rounded-full px-3 py-1.5 text-sm text-danger"
          disabled={saving}
          onClick={onRemove}
        >
          Remove
        </button>
      </div>
    );
  }

  return (
    <form
      class="flex gap-2"
      onSubmit={async (event) => {
        event.preventDefault();

        if (await onSave(key.trim())) {
          setKey('');
        }
      }}
    >
      <input
        class="focus-ring min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] placeholder:text-muted"
        type="password"
        autocomplete="off"
        value={key}
        placeholder="OpenRouter key, sk-or-…"
        aria-label="OpenRouter key"
        onInput={(event) => setKey(event.currentTarget.value)}
      />
      <button
        type="submit"
        class="focus-ring shrink-0 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink disabled:opacity-30"
        disabled={saving || key.trim().length < 10}
      >
        {saving ? 'Checking' : 'Save'}
      </button>
    </form>
  );
}
