import { useMemory } from '../../hooks/use-memory';
import { BackLink } from '../BackLink';
import { MemoryStoreCard } from './MemoryStoreCard';

export function Memory() {
  const { memory, error, save } = useMemory();

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          What Achilles carries from one chat to the next. It adds to this itself; anything you
          change here applies to new chats.
        </p>
        {error && <p class="text-sm text-danger">{error}</p>}
        {memory && (
          <>
            <MemoryStoreCard
              name="user"
              store={memory.user}
              onSave={(entries) => void save('user', entries)}
            />
            <MemoryStoreCard
              name="notes"
              store={memory.notes}
              onSave={(entries) => void save('notes', entries)}
            />
          </>
        )}
      </div>
    </div>
  );
}
