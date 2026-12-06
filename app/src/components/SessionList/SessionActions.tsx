import type { Project, Session } from '../../model';
import { compactCount } from '../../utility/sessions';
import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';

interface SessionActionsProps {
  session: Session;
  /** The projects it can be moved into. */
  projects: Project[];
  onRename: () => void;
  onPin: () => void;
  onDuplicate: () => void;
  /** Called with the project it is moved into, or null to take it out of its project. */
  onMove: (projectId: string | null) => void;
  onDelete: () => void;
}

const ACTION_CLASS =
  'focus-ring flex flex-1 flex-col items-center gap-1 rounded-md py-1.5 text-[11px] text-muted transition-colors hover:text-ink';

export function SessionActions(props: SessionActionsProps) {
  const { session, projects, onRename, onPin, onDuplicate, onDelete } = props;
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
      {projects.length > 0 && (
        <label class="flex items-center gap-2 px-1.5 pt-1.5 text-[11px] text-muted">
          <Icon name="folder" class="size-4 shrink-0" />
          <select
            class="focus-ring min-w-0 flex-1 rounded-md bg-transparent py-1 text-xs text-ink"
            aria-label="Project"
            value={session.projectId ?? ''}
            onChange={(event) => props.onMove(event.currentTarget.value || null)}
          >
            <option value="">No project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {session.tokens > 0 && (
        <p class="pt-1 text-center text-[11px] text-muted/80">
          {compactCount(session.tokens)} tokens used
        </p>
      )}
    </div>
  );
}
