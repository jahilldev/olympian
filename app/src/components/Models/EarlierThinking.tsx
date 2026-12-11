import { useThinking } from '../../hooks/use-thinking';
import { Switch } from '../Switch';

const TITLE = 'Keep earlier thinking';

/** Whether a local model rereads what it thought in earlier turns, or only what it answered. */
export function EarlierThinking() {
  const thinking = useThinking();

  return (
    <section class="flex flex-col gap-2">
      <div class="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
        <div class="min-w-0 flex-1">
          <p class="text-[15px] font-medium">{TITLE}</p>
          <p class="text-sm text-muted">
            On, a local model rereads what it thought in earlier turns as well as what it answered.
            Off, a long chat holds far less and stays faster. Changing it restarts the assistant.
          </p>
        </div>
        <Switch
          label={TITLE}
          on={thinking.keepEarlierThinking === true}
          disabled={thinking.keepEarlierThinking === null || thinking.saving}
          onToggle={() => void thinking.toggle()}
        />
      </div>
      {thinking.error && <p class="text-sm text-danger">{thinking.error}</p>}
    </section>
  );
}
