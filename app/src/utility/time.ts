const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** "now", "5m", "3h", "2d", then a date: short enough for a list row. */
export function shortAge(isoTime: string | null, now = Date.now()): string {
  if (!isoTime) {
    return '';
  }

  const ageMs = now - new Date(isoTime).getTime();

  if (ageMs < MINUTE_MS) {
    return 'now';
  }

  if (ageMs < HOUR_MS) {
    return `${Math.floor(ageMs / MINUTE_MS)}m`;
  }

  if (ageMs < DAY_MS) {
    return `${Math.floor(ageMs / HOUR_MS)}h`;
  }

  if (ageMs < 7 * DAY_MS) {
    return `${Math.floor(ageMs / DAY_MS)}d`;
  }

  return new Date(isoTime).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** A date and time in the reader's own locale, e.g. "Sat 5 Dec, 08:00". */
export function dateTime(isoTime: string | null): string {
  if (!isoTime) {
    return '';
  }

  return new Date(isoTime).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
