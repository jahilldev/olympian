import { REPLY_MODE_CHOICES, type ReplyMode } from '../../model';
import { Icon } from '../Icon';

interface ReplyModeSettingProps {
  /** How much thinking a message in the project's chats starts with; null is Standard. */
  replyMode: ReplyMode | null;
  saving: boolean;
  onPick: (replyMode: ReplyMode | null) => void;
}

/** The project's default amount of thinking, picked from the composer's own choices. */
export function ReplyModeSetting({ replyMode, saving, onPick }: ReplyModeSettingProps) {
  const current =
    REPLY_MODE_CHOICES.find((choice) => choice.mode === replyMode) ?? REPLY_MODE_CHOICES[0];

  return (
    <div class="flex flex-col gap-3 border-t border-line pt-5">
      <div class="flex flex-col gap-1">
        <p class="text-sm font-medium">Thinking</p>
        <p class="text-sm text-muted">
          How much thinking a new chat in this project starts with. Changing it in a chat keeps that
          chat on the new level until it is changed again.
        </p>
      </div>
      <div role="radiogroup" aria-label="Thinking" class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {REPLY_MODE_CHOICES.map((choice) => (
          <button
            key={choice.label}
            type="button"
            role="radio"
            aria-checked={choice.mode === replyMode}
            disabled={saving}
            class={`focus-ring flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-medium transition-colors disabled:opacity-60 ${
              choice.mode === replyMode
                ? 'border-accent/30 bg-accent/10 text-accent'
                : 'border-line text-muted hover:text-ink'
            }`}
            onClick={() => onPick(choice.mode)}
          >
            <Icon name={choice.icon} class="size-4" />
            {choice.label}
          </button>
        ))}
      </div>
      <p class="text-xs text-muted">{current.hint}</p>
    </div>
  );
}
