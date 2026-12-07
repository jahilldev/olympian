import { useEffect, useRef, useState } from 'preact/hooks';
import { useAttachments } from '../../hooks/use-attachments';
import { useDictation } from '../../hooks/use-dictation';
import {
  COMPOSER_MAX_HEIGHT_PX,
  type ContextUse,
  type MessageEdit,
  type ModelChoice,
  type Outgoing,
  type ReplyMode,
  type SharedOpening,
} from '../../model';
import { Icon } from '../Icon';
import { Attachments } from './Attachments';
import { ChatSettings } from './ChatSettings';
import { ContextRing } from './ContextRing';
import { ModelPicker } from './ModelPicker';
import { ModePicker } from './ModePicker';

interface ComposerProps {
  running: boolean;
  /** How full the model's context is in this chat; null when that cannot be told. */
  context: ContextUse | null;
  /** Makes the chat shorter; thoroughly is slower and keeps more of the detail. */
  onCompact: (thorough: boolean) => void;
  /** Whether this chat approves what the assistant asks to do by itself. */
  approvesUnasked: boolean;
  onToggleApprovesUnasked: () => void;
  /** What another app shared, to start the message with; taken once. */
  opening: SharedOpening | null;
  onOpeningTaken: () => void;
  /** A sent message taken back to be changed; sending replaces it and everything after it. */
  editing: MessageEdit | null;
  onCancelEdit: () => void;
  modelChoice: ModelChoice;
  /** How much thinking the chat's messages ask for; null is Standard. */
  mode: ReplyMode | null;
  /** The project's default level, which the picker does not mark out; null is Standard. */
  defaultMode: ReplyMode | null;
  onPickMode: (mode: ReplyMode | null) => void;
  /** Whether speech is transcribed on the model server and not by the browser. */
  transcribeOnServer: boolean;
  onSend: (outgoing: Outgoing) => void;
  /** Adds a note to the reply being written. */
  onSteer: (text: string) => void;
  onStop: () => void;
}

const ROUND_BUTTON = 'focus-ring grid size-9 shrink-0 place-items-center rounded-full';

const QUIET_BUTTON = `${ROUND_BUTTON} text-muted transition-colors hover:text-ink disabled:opacity-30`;

function dictationLabel(dictation: { listening: boolean; transcribing: boolean }): string {
  if (dictation.transcribing) {
    return 'Writing out what you said';
  }

  return dictation.listening ? 'Stop listening' : 'Speak a message';
}

export function Composer(props: ComposerProps) {
  const { running, opening, onOpeningTaken, editing, onCancelEdit, onSend, onSteer, onStop } =
    props;
  const [text, setText] = useState('');
  const { mode } = props;
  const textarea = useRef<HTMLTextAreaElement>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const attachments = useAttachments();
  const dictation = useDictation(
    (phrase) => setText((current) => `${current} ${phrase}`.trim()),
    props.transcribeOnServer,
  );
  const hasText = text.trim().length > 0;
  const { addFromWorkspace, restore } = attachments;

  useEffect(() => {
    if (opening) {
      setText(opening.text);
      void addFromWorkspace(opening.files);
      onOpeningTaken();
    }
  }, [opening, addFromWorkspace, onOpeningTaken]);

  useEffect(() => {
    if (editing) {
      setText(editing.text);
      restore(editing);
      textarea.current?.focus();
    }
  }, [editing, restore]);

  const cancelEdit = () => {
    setText('');
    attachments.clear();
    onCancelEdit();
  };

  const submit = () => {
    if (!hasText || attachments.uploading) {
      return;
    }

    if (running) {
      onSteer(text.trim());
    } else {
      onSend({ text: text.trim(), images: attachments.images, files: attachments.files, mode });
      attachments.clear();
    }

    setText('');

    if (textarea.current) {
      textarea.current.style.height = 'auto';
      textarea.current.style.overflowY = 'hidden';
    }
  };

  const grow = (element: HTMLTextAreaElement) => {
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, COMPOSER_MAX_HEIGHT_PX)}px`;
    // The box scrolls, and shows a scrollbar, only once it has stopped growing. Left to scroll
    // always, a phone draws a scrollbar thumb beside two lines of text as a stray grey line.
    element.style.overflowY = element.scrollHeight > COMPOSER_MAX_HEIGHT_PX ? 'auto' : 'hidden';
  };

  return (
    <form
      class="rounded-3xl border border-line bg-surface p-1.5 shadow-sm transition-colors focus-within:border-accent/60"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {editing && (
        <div class="flex items-center gap-2 px-3 pt-1.5 text-xs text-muted">
          <Icon name="pencil" class="size-3.5 shrink-0" />
          <p class="min-w-0 flex-1">Sending replaces the message and everything after it.</p>
          <button
            type="button"
            class="focus-ring rounded-md px-1.5 py-0.5 font-medium text-ink"
            onClick={cancelEdit}
          >
            Cancel
          </button>
        </div>
      )}
      <Attachments
        images={attachments.images}
        files={attachments.files}
        uploading={attachments.uploading}
        onRemoveImage={attachments.removeImage}
        onRemoveFile={attachments.removeFile}
      />
      {attachments.error && <p class="px-3 pt-1 text-xs text-danger">{attachments.error}</p>}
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
      <div class="flex items-start gap-0.5">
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
          class="max-h-[200px] min-h-[48px] min-w-0 flex-1 resize-none overflow-y-hidden bg-transparent py-1.5 pr-2 pl-1 text-[15px] leading-6 outline-none placeholder:text-muted"
          rows={2}
          placeholder={running ? 'Add a note while Olympian works' : 'Ask Olympian'}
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
      </div>
      <div class="flex items-center justify-end gap-0.5">
        <ChatSettings
          approvesUnasked={props.approvesUnasked}
          onToggleApprovesUnasked={props.onToggleApprovesUnasked}
        />
        {props.context && <ContextRing context={props.context} onCompact={props.onCompact} />}
        {!running && (
          <ModePicker mode={mode} defaultMode={props.defaultMode} onPick={props.onPickMode} />
        )}
        {!running && <ModelPicker choice={props.modelChoice} />}
        {running && <span class="mr-auto" />}
        {dictation.supported && (
          <button
            type="button"
            class={
              dictation.listening || dictation.transcribing
                ? `${ROUND_BUTTON} dot-pulse text-accent`
                : QUIET_BUTTON
            }
            aria-label={dictationLabel(dictation)}
            aria-pressed={dictation.listening}
            disabled={dictation.transcribing}
            onClick={dictation.listening ? dictation.stop : dictation.start}
          >
            <Icon name="mic" />
          </button>
        )}
        {(!running || hasText) && (
          <button
            type="submit"
            class={`${ROUND_BUTTON} bg-accent text-accent-ink transition-colors disabled:bg-raised disabled:text-muted`}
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
