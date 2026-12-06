import { useSessionList } from '../../hooks/use-session-list';
import type { Project, Session, SessionChanges } from '../../model';
import { Icon } from '../Icon';
import { SearchHitRow } from './SearchHitRow';
import { SessionRow } from './SessionRow';

interface SessionListProps {
  sessions: Session[];
  /** The projects a chat can be moved into. */
  projects: Project[];
  activeSessionId: string | null;
  onUpdate: (sessionId: string, changes: SessionChanges) => void;
  onDuplicate: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
}

export function SessionList(props: SessionListProps) {
  const { sessions, activeSessionId, onUpdate, onDuplicate, onDelete } = props;
  const list = useSessionList(sessions);

  if (sessions.length === 0) {
    return <p class="px-3 py-2 text-sm text-muted">No chats yet.</p>;
  }

  return (
    <div class="flex flex-col gap-1.5">
      <label class="mx-1 flex items-center gap-2 rounded-lg bg-raised px-2.5 text-muted focus-within:text-ink">
        <Icon name="search" class="size-4 shrink-0" />
        <input
          type="search"
          class="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-ink outline-none placeholder:text-muted"
          placeholder="Search chats and messages"
          aria-label="Search chats and messages"
          value={list.search}
          onInput={(event) => list.setSearch(event.currentTarget.value)}
        />
      </label>
      {list.visible.length === 0 && list.messageHits.length === 0 && (
        <p class="px-3 py-2 text-sm text-muted">No chats match.</p>
      )}
      <ul class="flex flex-col gap-0.5">
        {list.visible.map((session) => (
          <SessionRow
            key={session.id}
            session={session}
            projects={props.projects}
            active={session.id === activeSessionId}
            actionsOpen={list.openSessionId === session.id}
            renaming={list.renamingSessionId === session.id}
            onToggleActions={() => list.toggleActions(session.id)}
            onCloseActions={list.closeActions}
            onStartRenaming={() => list.startRenaming(session.id)}
            onRename={(title) => {
              list.stopRenaming();

              if (title && title !== session.title) {
                onUpdate(session.id, { title });
              }
            }}
            onPin={() => {
              list.closeActions();
              onUpdate(session.id, { pinned: !session.pinned });
            }}
            onDuplicate={() => {
              list.closeActions();
              onDuplicate(session.id);
            }}
            onMove={(projectId) => {
              list.closeActions();
              onUpdate(session.id, { projectId });
            }}
            onDelete={() => onDelete(session.id)}
          />
        ))}
      </ul>
      {list.messageHits.length > 0 && (
        <>
          <h3 class="px-3 pt-2 text-xs font-medium tracking-wide text-muted uppercase">
            In messages
          </h3>
          <ul class="flex flex-col gap-0.5">
            {list.messageHits.map((hit) => (
              <SearchHitRow key={`${hit.sessionId}-${hit.messageId}`} hit={hit} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
