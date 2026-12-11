import { Link } from 'wouter-preact';
import type { ApprovalChoice, InboxItem } from '../../model';
import { inboxPath, inboxTitle } from '../../utility/inbox';
import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';

interface InboxRowProps {
  item: InboxItem;
  onApproval: (sessionId: string, choice: ApprovalChoice) => void;
  onHandover: (item: Extract<InboxItem, { kind: 'handover' }>, start: boolean) => void;
}

const ICONS: Record<InboxItem['kind'], IconName> = {
  approval: 'shield',
  handover: 'flow',
  instructions: 'folder',
  failure: 'alert',
};

const QUIET_BUTTON =
  'focus-ring rounded-full border border-line px-4 py-2 text-sm text-muted hover:text-ink';

const MAIN_BUTTON = 'focus-ring rounded-full bg-accent px-4 py-2 text-sm font-medium text-white';

export function InboxRow({ item, onApproval, onHandover }: InboxRowProps) {
  return (
    <li class="flex flex-col gap-3 p-4">
      <div class="flex items-start gap-3">
        <Icon
          name={ICONS[item.kind]}
          class={`mt-0.5 size-5 shrink-0 ${item.kind === 'failure' ? 'text-danger' : 'text-accent'}`}
        />
        <div class="min-w-0 flex-1">
          <p class="text-[15px] font-medium">{inboxTitle(item)}</p>
          {item.detail && (
            <p class="mt-1 line-clamp-4 text-sm break-words whitespace-pre-wrap text-muted">
              {item.detail}
            </p>
          )}
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 pl-8">
        {item.kind === 'approval' && (
          <>
            <button
              type="button"
              class={MAIN_BUTTON}
              onClick={() => onApproval(item.sessionId, 'once')}
            >
              Approve
            </button>
            <button
              type="button"
              class={QUIET_BUTTON}
              onClick={() => onApproval(item.sessionId, 'deny')}
            >
              Deny
            </button>
          </>
        )}
        {item.kind === 'handover' && (
          <>
            <button type="button" class={MAIN_BUTTON} onClick={() => onHandover(item, true)}>
              Go ahead
            </button>
            <button type="button" class={QUIET_BUTTON} onClick={() => onHandover(item, false)}>
              Skip
            </button>
          </>
        )}
        <Link href={inboxPath(item)} class={QUIET_BUTTON}>
          {item.kind === 'instructions' ? 'Review' : 'Open'}
        </Link>
      </div>
    </li>
  );
}
