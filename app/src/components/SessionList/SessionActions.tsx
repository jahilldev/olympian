import type { Ref } from 'preact';
import { useState } from 'preact/hooks';
import type { MenuPlace, Project, Session } from '../../model';
import { compactCount } from '../../utility/sessions';
import { FloatingMenu } from '../FloatingMenu';
import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';
import { SessionProjects } from './SessionProjects';

interface SessionActionsProps {
  session: Session;
  /** The projects it can be moved into. */
  projects: Project[];
  menuRef: Ref<HTMLDivElement>;
  /** Where the menu is drawn; null until it has been measured, when it is drawn unseen. */
  place: MenuPlace | null;
  onRename: () => void;
  onPin: () => void;
  onDuplicate: () => void;
  /** Called with the project it is moved into, or null to take it out of its project. */
  onMove: (projectId: string | null) => void;
  onDelete: () => void;
}

const ITEM_CLASS =
  'focus-ring flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-raised';

/** What can be done with a chat, as a menu that floats beside its row. */
export function SessionActions(props: SessionActionsProps) {
  const { session, projects, place, onRename, onPin, onDuplicate, onDelete } = props;
  const [view, setView] = useState<'actions' | 'projects' | 'delete'>('actions');
  const projectName = projects.find((project) => project.id === session.projectId)?.name;
  const actions: { label: string; icon: IconName; onClick: () => void }[] = [
    { label: 'Rename', icon: 'pencil', onClick: onRename },
    { label: session.pinned ? 'Unpin' : 'Pin to top', icon: 'pin', onClick: onPin },
    { label: 'Duplicate', icon: 'copy', onClick: onDuplicate },
  ];

  return (
    <FloatingMenu menuRef={props.menuRef} place={place} role="menu" label="Chat actions">
      {view === 'projects' && (
        <SessionProjects
          projects={projects}
          projectId={session.projectId ?? null}
          onBack={() => setView('actions')}
          onMove={props.onMove}
        />
      )}
      {view === 'delete' && (
        <div class="flex flex-col gap-2 p-2">
          <p class="text-sm">Delete this chat for good?</p>
          <div class="flex gap-2">
            <button
              type="button"
              role="menuitem"
              class="focus-ring flex-1 rounded-full bg-danger px-3 py-1.5 text-sm font-medium text-white"
              onClick={onDelete}
            >
              Delete
            </button>
            <button
              type="button"
              role="menuitem"
              class="focus-ring flex-1 rounded-full border border-line px-3 py-1.5 text-sm"
              onClick={() => setView('actions')}
            >
              Keep
            </button>
          </div>
        </div>
      )}
      {view === 'actions' && (
        <>
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              role="menuitem"
              class={ITEM_CLASS}
              onClick={action.onClick}
            >
              <Icon name={action.icon} class="size-4 shrink-0 text-muted" />
              {action.label}
            </button>
          ))}
          {projects.length > 0 && (
            <button
              type="button"
              role="menuitem"
              class={ITEM_CLASS}
              onClick={() => setView('projects')}
            >
              <Icon name="folder" class="size-4 shrink-0 text-muted" />
              <span class="shrink-0">Move to</span>
              <span class="min-w-0 flex-1 truncate text-right text-xs text-muted">
                {projectName ?? 'No project'}
              </span>
              <Icon name="chevron" class="size-3.5 shrink-0 text-muted" />
            </button>
          )}
          <div class="my-1 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            class={`${ITEM_CLASS} text-danger`}
            onClick={() => setView('delete')}
          >
            <Icon name="trash" class="size-4 shrink-0" />
            Delete
          </button>
          {session.tokens > 0 && (
            <p class="mt-1 border-t border-line px-2.5 pt-2 pb-1 text-[11px] text-muted">
              {compactCount(session.tokens)} tokens used
            </p>
          )}
        </>
      )}
    </FloatingMenu>
  );
}
