import type { Message } from '../../model';
import { FileChips } from '../FileChips';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';
import { MessageActions } from './MessageActions';
import { WorkLog } from './WorkLog';

interface MessageBubbleProps {
  message: Message;
  /** Where each image the message carried loads from. */
  imageUrls: string[];
  copied: boolean;
  speaking: boolean;
  onCopy: () => void;
  /** Absent where the device cannot speak. */
  onReadAloud?: () => void;
  /** Absent while the chat cannot go back to this message: a reply is being written, or it is not stored yet. */
  onRetry?: () => void;
  onEdit?: () => void;
}

export function MessageBubble(props: MessageBubbleProps) {
  const { message, imageUrls, copied, speaking, onCopy, onReadAloud, onRetry, onEdit } = props;

  if (message.role === 'user') {
    return (
      <div id={`message-${message.id}`} class="flex scroll-mt-4 flex-col items-end gap-1.5">
        {imageUrls.length > 0 && (
          <ul class="flex max-w-[85%] flex-wrap justify-end gap-1.5">
            {imageUrls.map((imageUrl) => (
              <li key={imageUrl}>
                <img
                  src={imageUrl}
                  alt="Attached image"
                  loading="lazy"
                  class="max-h-48 max-w-full rounded-xl border border-line object-cover"
                  // An image Hermes no longer keeps leaves no broken frame behind.
                  onError={(event) => event.currentTarget.closest('li')?.remove()}
                />
              </li>
            ))}
          </ul>
        )}
        <div class="max-w-[85%] rounded-2xl rounded-br-md bg-raised px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
        <div class="flex max-w-[85%] justify-end">
          <FileChips files={message.files} />
        </div>
        {onEdit && (
          <button
            type="button"
            class="focus-ring -mt-0.5 rounded-md p-1.5 text-muted/70 transition-colors hover:text-ink"
            aria-label="Edit this message"
            onClick={onEdit}
          >
            <Icon name="pencil" class="size-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div id={`message-${message.id}`} class="flex scroll-mt-4 flex-col gap-1.5">
      <WorkLog tools={message.tools} thinking={message.thinking} />
      <Markdown text={message.content} />
      <FileChips files={message.files} />
      <MessageActions
        copied={copied}
        speaking={speaking}
        onCopy={onCopy}
        onReadAloud={onReadAloud}
        onRetry={onRetry}
      />
    </div>
  );
}
