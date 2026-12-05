import { useEffect, useRef, useState } from 'preact/hooks';
import { useAttachments } from '../../hooks/use-attachments';
import { useDictation } from '../../hooks/use-dictation';
import type { Outgoing, SharedOpening } from '../../model';
import { Icon } from '../Icon';
import { Attachments } from './Attachments';

interface ComposerProps {
  running: boolean;
  /** What another app shared, to start the message with; taken once. */
  opening: SharedOpening | null;
  onOpeningTaken: () => void;
  onSend: (outgoing: Outgoing) => void;
  /** Adds a note to the reply being written. */
  onSteer: (text: string) => void;
  onStop: () => void;
}

const ROUND_BUTTON = 'focus-ring grid size-9 shrink-0 place-items-center rounded-full';

const QUIET_BUTTON = `${ROUND_BUTTON} text-muted transition-colors hover:text-ink disabled:opacity-30`;

export function Composer(props: ComposerProps) {
  const { running, opening, onOpeningTaken, onSend, onSteer, onStop } = props;
  const [text, setText] = useState('');
  const textarea = useRef<HTMLTextAreaElement>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const attachments = useAttachments();
  const dictation = useDictation((phrase) => setText((current) => `${current} ${phrase}`.trim()));
  const hasText = text.trim().length > 0;
  const { addFromWorkspace } = attachments;

  useEffect(() => {
    if (opening) {
      setText(opening.text);
      void addFromWorkspace(opening.files);
      onOpeningTaken();
    }
  }, [opening, addFromWorkspace, onOpeningTaken]);

  const submit = () => {
    if (!hasText || attachments.uploading) {
      return;
    }

    if (running) {
      onSteer(text.trim());
    } else {
      onSend({ text: text.trim(), images: attachments.images, files: attachments.files });
      attachments.clear();
    }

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
      class="rounded-3xl border border-line bg-surface p-1.5 shadow-sm transition-colors focus-within:border-accent/60"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Attachments
        images={attachments.images}
        files={attachments.files}
        uploading={attachments.uploading}
        onRemoveImage={attachments.removeImage}
        onRemoveFile={attachments.removeFile}
      />
      {attachments.error && <p class="px-3 pt-1 text-xs text-danger">{attachments.error}</p>}
      <div class="flex items-end gap-0.5">
        <input
          ref={filePicker}
          type="file"
          multiple
          class="hidden"
          onChange={(event) => {
            void attachments.add([...(event.currentTarget.files ?? [])]);
            event.currentTarget.value = '';
          }}
        />
        <button
          type="button"
          class={QUIET_BUTTON}
          aria-label="Attach a file or image"
          disabled={running || attachments.full}
          onClick={() => filePicker.current?.click()}
        >
          <Icon name="paperclip" />
        </button>
        <textarea
          ref={textarea}
          class="max-h-[200px] min-h-[24px] flex-1 resize-none self-center bg-transparent px-1.5 py-1.5 text-[15px] leading-6 outline-none placeholder:text-muted"
          rows={1}
          placeholder={running ? 'Add a note while Achilles works' : 'Ask Achilles'}
          aria-label="Message"
          value={text}
          onInput={(event) => {
            setText(event.currentTarget.value);
            grow(event.currentTarget);
          }}
          onPaste={(event) => {
            const pastedImages = [...(event.clipboardData?.files ?? [])];

            if (pastedImages.length > 0 && !running) {
              void attachments.add(pastedImages);
            }
          }}
          onKeyDown={(event) => {
            // Enter sends on a keyboard; on a phone it is the only way to start a new line.
            if (event.key === 'Enter' && !event.shiftKey && matchMedia('(pointer: fine)').matches) {
              event.preventDefault();
              submit();
            }
          }}
        />
        {dictation.supported && (
          <button
            type="button"
            class={dictation.listening ? `${ROUND_BUTTON} dot-pulse text-accent` : QUIET_BUTTON}
            aria-label={dictation.listening ? 'Stop listening' : 'Speak a message'}
            aria-pressed={dictation.listening}
            onClick={dictation.listening ? dictation.stop : dictation.start}
          >
            <Icon name="mic" />
          </button>
        )}
        {(!running || hasText) && (
          <button
            type="submit"
            class={`${ROUND_BUTTON} bg-accent text-accent-ink transition-opacity disabled:opacity-30`}
            aria-label={running ? 'Add this note' : 'Send'}
            disabled={!hasText || attachments.uploading}
          >
            <Icon name="send" class="size-4" />
          </button>
        )}
        {running && (
          <button
            type="button"
            class={`${ROUND_BUTTON} bg-ink text-canvas`}
            aria-label="Stop"
            onClick={onStop}
          >
            <Icon name="stop" class="size-4" />
          </button>
        )}
      </div>
    </form>
  );
}
