import type { Message } from '../../model';
import { toolsSummary } from '../../utility/run';
import { Markdown } from '../Markdown';

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <div class="flex justify-end">
        <div class="max-w-[85%] rounded-2xl rounded-br-md bg-raised px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div class="flex flex-col gap-1.5">
      {message.tools.length > 0 && <p class="text-xs text-muted">{toolsSummary(message.tools)}</p>}
      <Markdown text={message.content} />
    </div>
  );
}
