import { useActivity } from '../../hooks/use-activity';
import { activityStanding, activityTitle } from '../../utility/activity';
import { dateTime } from '../../utility/time';
import { BackLink } from '../BackLink';
import { ActivityLink } from './ActivityLink';

export function Activity() {
  const { entries, error } = useActivity();

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          What Olympian did outside its sandbox: each use of a connected service, by a chat or by a
          scheduled task, and each command it had to ask about, with how you answered.
        </p>
        {error && <p class="text-sm text-danger">{error}</p>}
        {entries?.length === 0 && (
          <p class="rounded-xl border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
            Nothing yet.
          </p>
        )}
        {entries && entries.length > 0 && (
          <ul class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {entries.map((entry) => (
              <li key={entry.id} class="flex flex-col gap-1 px-4 py-3">
                <div class="flex items-baseline gap-3">
                  <p class="min-w-0 flex-1 truncate text-[15px] font-medium">
                    {activityTitle(entry)}
                  </p>
                  <p class="shrink-0 text-xs text-muted tabular-nums">{dateTime(entry.at)}</p>
                </div>
                {entry.detail && (
                  <p class="line-clamp-3 text-sm break-words whitespace-pre-wrap text-muted">
                    {entry.detail}
                  </p>
                )}
                {entry.error && (
                  <p class="line-clamp-3 text-sm break-words text-danger">{entry.error}</p>
                )}
                <p class="flex items-center gap-3 text-xs">
                  <span class={entry.outcome === 'completed' ? 'text-muted' : 'text-danger'}>
                    {activityStanding(entry)}
                  </span>
                  <ActivityLink entry={entry} />
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
