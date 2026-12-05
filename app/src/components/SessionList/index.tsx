import { Link } from 'wouter-preact';
import type { Session } from '../../model';
import { shortAge } from '../../utility/time';
import { Icon } from '../Icon';

interface SessionListProps {
  sessions: Session[];
  activeSessionId: string | null;
  onDelete: (sessionId: string) => void;
}

export function SessionList({ sessions, activeSessionId, onDelete }: SessionListProps) {
  if (sessions.length === 0) {
    return <p class="px-3 py-2 text-sm text-muted">No chats yet.</p>;
  }

  return (
    <ul class="flex flex-col gap-0.5">
      {sessions.map((session) => (
        <li key={session.id} class="group relative">
          <Link
            href={`/chat/${session.id}`}
            class={`focus-ring flex items-center gap-2 rounded-lg px-3 py-2 pr-10 text-sm transition-colors hover:bg-raised ${
              session.id === activeSessionId ? 'bg-raised text-ink' : 'text-ink/80'
            }`}
          >
            {session.running && <span class="dot-pulse size-1.5 shrink-0 rounded-full bg-accent" />}
            <span class="truncate">{session.title ?? session.preview ?? 'New chat'}</span>
            <span class="ml-auto shrink-0 text-xs text-muted group-hover:invisible [@media(hover:none)]:invisible">
              {shortAge(session.lastActiveAt)}
            </span>
          </Link>
          <button
            type="button"
            class="focus-ring absolute top-1/2 right-1.5 hidden -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-danger group-hover:block focus-visible:block [@media(hover:none)]:block"
            aria-label={`Delete ${session.title ?? 'chat'}`}
            onClick={() => onDelete(session.id)}
          >
            <Icon name="trash" class="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}
