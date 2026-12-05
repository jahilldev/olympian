import type { Turn } from '../../model';
import { FileChips } from '../FileChips';
import { Markdown } from '../Markdown';
import { WorkLog } from '../WorkLog';
import { MessageActions } from './MessageActions';

interface ReplyBubbleProps {
  reply: Extract<Turn, { kind: 'reply' }>;
  copied: boolean;
  speaking: boolean;
  onCopy: () => void;
  /** Absent where the device cannot speak. */
  onReadAloud?: () => void;
  /** Absent while the reply cannot be written again. */
  onRetry?: () => void;
}

export function ReplyBubble(props: ReplyBubbleProps) {
  const { reply, copied, speaking, onCopy, onReadAloud, onRetry } = props;

  return (
    <div class="flex flex-col gap-3">
      {reply.messageIds.map((messageId) => (
        <span key={messageId} id={`message-${messageId}`} class="-mb-3 scroll-mt-4" />
      ))}
      <WorkLog work={reply.work} />
      <Markdown text={reply.answer.content} />
      <FileChips files={reply.files} />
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
