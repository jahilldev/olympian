import { useRef, useState } from 'preact/hooks';
import { Icon } from '../Icon';

interface ComposerProps {
  running: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function Composer({ running, onSend, onStop }: ComposerProps) {
  const [text, setText] = useState('');
  const textarea = useRef<HTMLTextAreaElement>(null);
  const canSend = text.trim().length > 0 && !running;

  const submit = () => {
    if (!canSend) {
      return;
    }

    onSend(text.trim());
    setText('');

    if (textarea.current) {
      textarea.current.style.height = 'auto';
    }
  };

  const grow = (element: HTMLTextAreaElement) => {
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`;
  };

  return (
    <form
      class="flex items-end gap-2 rounded-3xl border border-line bg-surface p-2 pl-4 shadow-sm focus-within:border-accent/60"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={textarea}
        class="max-h-[200px] min-h-[24px] flex-1 resize-none self-center bg-transparent py-1.5 text-[15px] leading-6 outline-none placeholder:text-muted"
        rows={1}
        placeholder="Ask Achilles"
        aria-label="Message"
        value={text}
        onInput={(event) => {
          setText(event.currentTarget.value);
          grow(event.currentTarget);
        }}
        onKeyDown={(event) => {
          // Enter sends on a keyboard; on a phone it is the only way to start a new line.
          if (event.key === 'Enter' && !event.shiftKey && matchMedia('(pointer: fine)').matches) {
            event.preventDefault();
            submit();
          }
        }}
      />
      {running ? (
        <button
          type="button"
          class="focus-ring grid size-9 shrink-0 place-items-center rounded-full bg-ink text-canvas"
          aria-label="Stop"
          onClick={onStop}
        >
          <Icon name="stop" class="size-4" />
        </button>
      ) : (
        <button
          type="submit"
          class="focus-ring grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition-opacity disabled:opacity-30"
          aria-label="Send"
          disabled={!canSend}
        >
          <Icon name="send" class="size-4" />
        </button>
      )}
    </form>
  );
}
