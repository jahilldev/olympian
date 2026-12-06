import type { Turn } from '../../model';
import { replyParts, replyStatsLine } from '../../utility/conversation';
import { isImagePath } from '../../utility/files';
import { FileChips } from '../FileChips';
import { Markdown } from '../Markdown';
import { WorkLog } from '../WorkLog';
import { MessageActions } from './MessageActions';
import { WorkspaceImage } from './WorkspaceImage';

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
  const parts = replyParts(reply.answer.content, reply.files);
  const placedPaths = parts.flatMap((part) => (part.kind === 'image' ? part.path : []));
  const imagePaths = reply.files.filter((path) => isImagePath(path) && !placedPaths.includes(path));

  return (
    <div class="flex flex-col gap-3">
      {reply.messageIds.map((messageId) => (
        <span key={messageId} id={`message-${messageId}`} class="-mb-3 scroll-mt-4" />
      ))}
      <WorkLog work={reply.work} />
      {parts.map((part, index) =>
        part.kind === 'text' ? (
          <Markdown key={index} text={part.text} />
        ) : (
          <WorkspaceImage key={index} imagePath={part.path} />
        ),
      )}
      {imagePaths.length > 0 && (
        <div class="flex flex-wrap gap-2">
          {imagePaths.map((imagePath) => (
            <WorkspaceImage key={imagePath} imagePath={imagePath} />
          ))}
        </div>
      )}
      <FileChips files={reply.files.filter((path) => !isImagePath(path))} />
      <div class="flex items-center gap-3">
        <MessageActions
          copied={copied}
          speaking={speaking}
          onCopy={onCopy}
          onReadAloud={onReadAloud}
          onRetry={onRetry}
        />
        {reply.answer.stats && (
          <p class="truncate text-xs text-muted/80 tabular-nums">
            {replyStatsLine(reply.answer.stats)}
          </p>
        )}
      </div>
    </div>
  );
}
