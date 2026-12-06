import type { Session, SessionChanges } from '../../model';
import { SessionList } from '../SessionList';

interface ProjectChatsProps {
  sessions: Session[];
  onUpdate: (sessionId: string, changes: SessionChanges) => void;
  onDuplicate: (sessionId: string) => void;
  onDelete: (sessionId: string) => void;
}

/** A project's chats, each to open, rename, pin, duplicate or delete as in the sidebar. */
export function ProjectChats({ sessions, onUpdate, onDuplicate, onDelete }: ProjectChatsProps) {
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
        activeSessionId={null}
        onUpdate={onUpdate}
        onDuplicate={onDuplicate}
        onDelete={onDelete}
      />
    </div>
  );
}
