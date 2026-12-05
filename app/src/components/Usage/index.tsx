import { Link } from 'wouter-preact';
import { USAGE_DAYS, USAGE_TOP_CHATS, type Session } from '../../model';
import { compactCount, sessionName } from '../../utility/sessions';
import { heaviestSessions, usageByDay } from '../../utility/usage';
import { BackLink } from '../BackLink';
import { DayColumns } from './DayColumns';

interface UsageProps {
  sessions: Session[];
}

export function Usage({ sessions }: UsageProps) {
  const days = usageByDay(sessions, USAGE_DAYS);
  const totalTokens = sessions.reduce((total, session) => total + session.tokens, 0);
  const windowTokens = days.reduce((total, day) => total + day.tokens, 0);
  const heaviest = heaviestSessions(sessions, USAGE_TOP_CHATS);

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <BackLink href="/settings" label="Settings" />
        <p class="text-sm text-muted">
          Tokens the model has read and written. It runs on your own machine, so this is a measure
          of work, not of cost.
        </p>
        <dl class="grid grid-cols-2 gap-3">
          <div class="rounded-xl border border-line bg-surface p-4">
            <dt class="text-sm text-muted">Last {USAGE_DAYS} days</dt>
            <dd class="font-display text-3xl tracking-tight">{compactCount(windowTokens)}</dd>
          </div>
          <div class="rounded-xl border border-line bg-surface p-4">
            <dt class="text-sm text-muted">All {sessions.length} chats</dt>
            <dd class="font-display text-3xl tracking-tight">{compactCount(totalTokens)}</dd>
          </div>
        </dl>
        <section class="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
          <h2 class="text-[15px] font-medium">Tokens by day</h2>
          <DayColumns days={days} />
          <p class="text-xs text-muted">A chat counts on the day it was last active.</p>
        </section>
        {heaviest.length > 0 && (
          <section class="flex flex-col gap-2">
            <h2 class="px-1 text-xs font-medium tracking-wide text-muted uppercase">
              Largest chats
            </h2>
            <ul class="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {heaviest.map((session) => (
                <li key={session.id}>
                  <Link
                    href={`/chat/${session.id}`}
                    class="focus-ring flex items-center gap-3 px-4 py-3 text-[15px] transition-colors hover:bg-raised"
                  >
                    <span class="min-w-0 flex-1 truncate">{sessionName(session)}</span>
                    <span class="shrink-0 text-sm text-muted tabular-nums">
                      {compactCount(session.tokens)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
