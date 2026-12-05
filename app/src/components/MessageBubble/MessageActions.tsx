import { Icon } from '../Icon';

interface MessageActionsProps {
  copied: boolean;
  speaking: boolean;
  onCopy: () => void;
  onReadAloud?: () => void;
}

const ACTION_CLASS = 'focus-ring rounded-md p-1.5 text-muted/70 transition-colors hover:text-ink';

export function MessageActions({ copied, speaking, onCopy, onReadAloud }: MessageActionsProps) {
  return (
    <div class="-ml-1.5 flex items-center">
      <button
        type="button"
        class={ACTION_CLASS}
        aria-label={copied ? 'Copied' : 'Copy'}
        onClick={onCopy}
      >
        <Icon name={copied ? 'check' : 'copy'} class="size-4" />
      </button>
      {onReadAloud && (
        <button
          type="button"
          class={speaking ? `${ACTION_CLASS} text-accent` : ACTION_CLASS}
          aria-label={speaking ? 'Stop reading' : 'Read aloud'}
          aria-pressed={speaking}
          onClick={onReadAloud}
        >
          <Icon name={speaking ? 'stop' : 'speaker'} class="size-4" />
        </button>
      )}
    </div>
  );
}
