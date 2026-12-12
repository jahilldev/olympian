import type { Message } from '../../model';
import { finishedHelperCount, finishedHelpersHeading } from '../../utility/helpers';
import { Icon } from '../Icon';

interface HelpersFinishedNoteProps {
  message: Message;
}

/** The results Hermes added to the chat when its helpers finished: a line, open for the detail. */
export function HelpersFinishedNote({ message }: HelpersFinishedNoteProps) {
  return (
    <details
      id={`message-${message.id}`}
      class="group scroll-mt-4 rounded-xl border border-line bg-surface px-4 py-2.5"
    >
      <summary class="focus-ring flex cursor-pointer list-none items-center gap-2.5 text-sm">
        <Icon name="check" class="size-4 shrink-0 text-accent" />
        <span class="font-medium">
          {finishedHelpersHeading(finishedHelperCount(message.content))}
        </span>
        <span class="text-muted">· what they reported</span>
        <Icon
          name="chevron"
          class="ml-auto size-4 shrink-0 text-muted transition-transform group-open:rotate-90"
        />
      </summary>
      <pre class="mt-3 max-h-96 overflow-y-auto font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-muted">
        {message.content}
      </pre>
    </details>
  );
}
