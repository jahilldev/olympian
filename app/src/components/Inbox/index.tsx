import type { ApprovalChoice, InboxItem } from '../../model';
import { inboxKey } from '../../utility/inbox';
import { Icon } from '../Icon';
import { InboxRow } from './InboxRow';

interface InboxProps {
  items: InboxItem[];
  onApproval: (sessionId: string, choice: ApprovalChoice) => void;
  onHandover: (item: Extract<InboxItem, { kind: 'handover' }>, start: boolean) => void;
}

/** Everything that waits on the person, in one place, each answered where it is listed. */
export function Inbox({ items, onApproval, onHandover }: InboxProps) {
  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <p class="text-sm text-muted">
          What is waiting on you: a reply that wants permission, a flow that wants a go-ahead, new
          instructions proposed for a project, and flows whose last run failed.
        </p>
        {items.length === 0 ? (
          <div class="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface px-4 py-10 text-center">
            <Icon name="check" class="size-6 text-accent" />
            <p class="text-[15px] font-medium">Nothing is waiting on you</p>
          </div>
        ) : (
          <ul class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {items.map((item) => (
              <InboxRow
                key={inboxKey(item)}
                item={item}
                onApproval={onApproval}
                onHandover={onHandover}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
