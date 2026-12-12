import { Link } from 'wouter-preact';
import { useFloatingMenu } from '../../hooks/use-floating-menu';
import type { Project, Session } from '../../model';
import { sessionName } from '../../utility/sessions';
import { shortAge } from '../../utility/time';
import { Icon } from '../Icon';
import { SessionActions } from './SessionActions';

interface SessionRowProps {
  session: Session;
  projects: Project[];
  active: boolean;
  actionsOpen: boolean;
  renaming: boolean;
  onToggleActions: () => void;
  onCloseActions: () => void;
  onStartRenaming: () => void;
  /** Called with the new title, or an empty string when renaming was abandoned. */
  onRename: (title: string) => void;
  onPin: () => void;
  onDuplicate: () => void;
  onMove: (projectId: string | null) => void;
  onDelete: () => void;
}

export function SessionRow(props: SessionRowProps) {
  const { session, active, actionsOpen, renaming } = props;
  const highlighted = active || actionsOpen;
  const menu = useFloatingMenu(actionsOpen, props.onCloseActions);

  if (renaming) {
    return (
      <li>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            props.onRename(new FormData(event.currentTarget).get('title')?.toString().trim() ?? '');
          }}
        >
          <input
            name="title"
            class="focus-ring w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm"
            aria-label="Chat name"
            defaultValue={sessionName(session)}
            maxLength={120}
            ref={(input) => input?.focus()}
            onBlur={(event) => props.onRename(event.currentTarget.value.trim())}
            onKeyDown={(event) => event.key === 'Escape' && props.onRename('')}
          />
        </form>
      </li>
    );
  }

  return (
    <li
      class={`group rounded-lg transition-colors ${highlighted ? 'bg-raised' : 'hover:bg-raised'}`}
    >
      <div class="relative">
        <Link
          href={`/chat/${session.id}`}
          class={`focus-ring flex items-center gap-2 rounded-lg px-3 py-2 pr-10 text-sm ${
            highlighted ? 'text-ink' : 'text-ink/80'
          }`}
        >
          {(session.running || session.helpers.length > 0) && (
            <span class="dot-pulse size-1.5 shrink-0 rounded-full bg-accent" />
          )}
          {session.pinned && <Icon name="pin" class="size-3.5 shrink-0 text-accent" />}
          <span class="truncate">{sessionName(session)}</span>
          <span class="ml-auto shrink-0 text-xs text-muted group-hover:invisible [@media(hover:none)]:invisible">
            {shortAge(session.lastActiveAt)}
          </span>
        </Link>
        <button
          ref={menu.anchorRef}
          type="button"
          class={`focus-ring absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-ink group-hover:block focus-visible:block [@media(hover:none)]:block ${
            actionsOpen ? 'block' : 'hidden'
          }`}
          aria-label={`Actions for ${sessionName(session)}`}
          aria-haspopup="menu"
          aria-expanded={actionsOpen}
          onClick={props.onToggleActions}
        >
          <Icon name="more" class="size-4" />
        </button>
      </div>
      {actionsOpen && (
        <SessionActions
          session={session}
          projects={props.projects}
          menuRef={menu.menuRef}
          place={menu.place}
          onMove={props.onMove}
          onRename={props.onStartRenaming}
          onPin={props.onPin}
          onDuplicate={props.onDuplicate}
          onDelete={props.onDelete}
        />
      )}
    </li>
  );
}
