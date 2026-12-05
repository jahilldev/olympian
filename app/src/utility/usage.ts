import type { DayUsage, Session } from '../model';

function localDay(time: Date): string {
  return `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`;
}

/**
 * Tokens for each of the last `days` days, oldest first. A chat's tokens count on the day it was
 * last active: Hermes totals tokens per chat, not per day.
 */
export function usageByDay(sessions: Session[], days: number, now = new Date()): DayUsage[] {
  const tokensByDay = new Map<string, number>();

  for (const session of sessions) {
    if (session.lastActiveAt) {
      const day = localDay(new Date(session.lastActiveAt));

      tokensByDay.set(day, (tokensByDay.get(day) ?? 0) + session.tokens);
    }
  }

  return Array.from({ length: days }, (_, daysBack) => {
    const time = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - daysBack));
    const day = localDay(time);

    return { day, tokens: tokensByDay.get(day) ?? 0 };
  });
}

/** The chats that used the most tokens, most first; chats that used none are left out. */
export function heaviestSessions(sessions: Session[], count: number): Session[] {
  return sessions
    .filter((session) => session.tokens > 0)
    .sort((first, second) => second.tokens - first.tokens)
    .slice(0, count);
}

/** "2026-12-05" → "Sat 5 Dec". */
export function dayLabel(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
