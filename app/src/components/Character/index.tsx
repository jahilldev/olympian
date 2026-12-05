import { useCharacter } from '../../hooks/use-character';
import { BackLink } from '../BackLink';

export function Character() {
  const { character, text, setText, error, saving, unsaved, save, reset } = useCharacter();

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          How Achilles is told to be: its manner, what it should assume about you, what it should
          never do. It reads this when a chat starts, so a change applies to new chats.
        </p>
        {error && <p class="text-sm text-danger">{error}</p>}
        {character && (
          <>
            <textarea
              class="focus-ring min-h-[22rem] w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 font-mono text-sm leading-relaxed"
              aria-label="Character"
              maxLength={character.limit}
              value={text}
              onInput={(event) => setText(event.currentTarget.value)}
            />
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="focus-ring rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition-opacity disabled:opacity-40"
                disabled={!unsaved || saving || !text.trim()}
                onClick={() => void save()}
              >
                Save
              </button>
              {character.changed && (
                <button
                  type="button"
                  class="focus-ring rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:text-ink disabled:opacity-40"
                  disabled={saving}
                  onClick={() => void reset()}
                >
                  Restore the original
                </button>
              )}
              <span class="ml-auto text-xs text-muted tabular-nums">
                {text.length} / {character.limit}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
