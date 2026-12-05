import { useState } from 'preact/hooks';
import { MEMORY_COPY, type MemoryStore, type MemoryStoreName } from '../../model';
import { Icon } from '../Icon';

interface MemoryStoreCardProps {
  name: MemoryStoreName;
  store: MemoryStore;
  onSave: (entries: string[]) => void;
}

export function MemoryStoreCard({ name, store, onSave }: MemoryStoreCardProps) {
  const [newEntry, setNewEntry] = useState('');
  const { title, description } = MEMORY_COPY[name];
  const usedShare = Math.min(100, Math.round((store.used / store.limit) * 100));

  return (
    <section class="rounded-xl border border-line bg-surface">
      <header class="flex items-start gap-4 px-4 pt-4 pb-3">
        <div class="min-w-0 flex-1">
          <h2 class="text-[15px] font-medium">{title}</h2>
          <p class="text-sm text-muted">{description}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1.5 pt-1">
          <span class="text-xs text-muted">{usedShare}% full</span>
          <span class="h-1 w-16 overflow-hidden rounded-full bg-raised">
            <span class="block h-full rounded-full bg-accent" style={{ width: `${usedShare}%` }} />
          </span>
        </div>
      </header>
      <ul class="divide-y divide-line border-t border-line empty:hidden">
        {store.entries.map((entry, entryIndex) => (
          <li key={entry} class="flex items-start gap-2 py-2 pr-2 pl-4">
            <p class="min-w-0 flex-1 py-1 text-sm leading-relaxed whitespace-pre-wrap">{entry}</p>
            <button
              type="button"
              class="focus-ring shrink-0 rounded-md p-1.5 text-muted hover:text-danger"
              aria-label="Forget this"
              onClick={() => onSave(store.entries.filter((_, index) => index !== entryIndex))}
            >
              <Icon name="close" class="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <form
        class="flex items-center gap-2 border-t border-line p-2 pl-4"
        onSubmit={(event) => {
          event.preventDefault();

          if (newEntry.trim()) {
            onSave([...store.entries, newEntry.trim()]);
            setNewEntry('');
          }
        }}
      >
        <input
          class="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-muted"
          placeholder="Add something to remember"
          aria-label={`Add to ${title}`}
          value={newEntry}
          onInput={(event) => setNewEntry(event.currentTarget.value)}
        />
        <button
          type="submit"
          class="focus-ring grid size-8 shrink-0 place-items-center rounded-full bg-accent text-accent-ink disabled:opacity-30"
          aria-label="Add"
          disabled={!newEntry.trim()}
        >
          <Icon name="plus" class="size-4" />
        </button>
      </form>
    </section>
  );
}
