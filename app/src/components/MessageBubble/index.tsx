import type { Message } from '../../model';
import { FileChips } from '../FileChips';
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
}

export function MessageBubble(props: MessageBubbleProps) {
  const { message, imageUrls, copied, speaking, onCopy, onReadAloud } = props;

  if (message.role === 'user') {
    return (
      <div class="flex flex-col items-end gap-1.5">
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
      </div>
    );
  }

  return (
    <div class="flex flex-col gap-1.5">
      <WorkLog tools={message.tools} thinking={message.thinking} />
      <Markdown text={message.content} />
      <FileChips files={message.files} />
      <MessageActions
        copied={copied}
        speaking={speaking}
        onCopy={onCopy}
        onReadAloud={onReadAloud}
      />
    </div>
  );
}
