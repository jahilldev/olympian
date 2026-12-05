import type { Message } from '../../model';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';
import { MessageActions } from './MessageActions';
import { WorkLog } from './WorkLog';

interface MessageBubbleProps {
  message: Message;
  copied: boolean;
  speaking: boolean;
  onCopy: () => void;
  /** Absent where the device cannot speak. */
  onReadAloud?: () => void;
}

export function MessageBubble({
  message,
  copied,
  speaking,
  onCopy,
  onReadAloud,
}: MessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <div class="flex flex-col items-end gap-1">
        <div class="max-w-[85%] rounded-2xl rounded-br-md bg-raised px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
        {message.images > 0 && (
          <p class="flex items-center gap-1 text-xs text-muted">
            <Icon name="paperclip" class="size-3.5" />
            {message.images === 1 ? '1 image' : `${message.images} images`}
          </p>
        )}
      </div>
    );
  }

  return (
    <div class="flex flex-col gap-1.5">
      <WorkLog tools={message.tools} thinking={message.thinking} />
      <Markdown text={message.content} />
      <MessageActions
        copied={copied}
        speaking={speaking}
        onCopy={onCopy}
        onReadAloud={onReadAloud}
      />
    </div>
  );
}
