import type { Session } from '../../model';
import { compactCount } from '../../utility/sessions';
import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';

interface SessionActionsProps {
  session: Session;
  onRename: () => void;
  onPin: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const ACTION_CLASS =
  'focus-ring flex flex-1 flex-col items-center gap-1 rounded-md py-1.5 text-[11px] text-muted transition-colors hover:text-ink';

export function SessionActions({
  session,
  onRename,
  onPin,
  onDuplicate,
  onDelete,
}: SessionActionsProps) {
  const actions: { label: string; icon: IconName; onClick: () => void }[] = [
    { label: 'Rename', icon: 'pencil', onClick: onRename },
    { label: session.pinned ? 'Unpin' : 'Pin', icon: 'pin', onClick: onPin },
    { label: 'Duplicate', icon: 'copy', onClick: onDuplicate },
  ];

  return (
    <div class="px-1.5 pb-1.5">
      <div class="flex">
        {actions.map((action) => (
          <button key={action.label} type="button" class={ACTION_CLASS} onClick={action.onClick}>
            <Icon name={action.icon} class="size-4" />
            {action.label}
          </button>
        ))}
        <button type="button" class={`${ACTION_CLASS} hover:text-danger`} onClick={onDelete}>
          <Icon name="trash" class="size-4" />
          Delete
        </button>
      </div>
      {session.tokens > 0 && (
        <p class="pt-1 text-center text-[11px] text-muted/80">
          {compactCount(session.tokens)} tokens used
        </p>
      )}
    </div>
  );
}
