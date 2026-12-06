import type { Project, Session, SessionChanges } from '../../model';
import { SessionList } from '../SessionList';

interface ProjectChatsProps {
  sessions: Session[];
  /** Every project, for moving a chat to another. */
  projects: Project[];
  onUpdate: (sessionId: string, changes: SessionChanges) => void;
  onDuplicate: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
}

/** A project's chats, each to open, rename, pin, move, duplicate or delete as in the sidebar. */
export function ProjectChats(props: ProjectChatsProps) {
  const { sessions, onUpdate, onDuplicate, onDelete } = props;

  if (sessions.length === 0) {
    return (
      <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
        No chats yet. A chat started here is told the project's instructions and notes, and keeps
        its files in the project's folder.
      </p>
    );
  }

  return (
    <div class="rounded-xl border border-line bg-surface p-2">
      <SessionList
        sessions={sessions}
        projects={props.projects}
        activeSessionId={null}
        onUpdate={onUpdate}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
      />
    </div>
  );
}
