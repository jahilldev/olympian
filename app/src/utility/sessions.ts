import type { Session } from '../model';

/** The sessions whose title or first message holds the search words, pinned ones first. */
export function visibleSessions(sessions: Session[], search: string): Session[] {
  const searchWords = search.trim().toLowerCase();
  const matching = searchWords
    ? sessions.filter((session) =>
        `${session.title ?? ''} ${session.preview ?? ''}`.toLowerCase().includes(searchWords),
      )
    : sessions;

  return [...matching].sort((first, second) => Number(second.pinned) - Number(first.pinned));
}

export function sessionName(session: Session): string {
  return session.title ?? session.preview ?? 'New chat';
}

/** 950 → "950", 15300 → "15.3K": how much the model has read and written in a session. */
export function compactCount(count: number): string {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(
    count,
  );
}

/** How many chats other than the one on screen are being answered now. */
export function otherChatsRunning(
  sessions: Session[] | null,
  activeSessionId: string | null,
): number {
  return (sessions ?? []).filter((session) => session.running && session.id !== activeSessionId)
    .length;
}
