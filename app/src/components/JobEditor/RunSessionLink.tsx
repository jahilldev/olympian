import { Link } from 'wouter-preact';
import { Icon } from '../Icon';

interface RunSessionLinkProps {
  /** The session the run is written in. */
  sessionId: string;
  label: string;
}

/** The way into a run's own session: what the assistant did, step by step. */
export function RunSessionLink({ sessionId, label }: RunSessionLinkProps) {
  return (
    <Link
      href={`/chat/${encodeURIComponent(sessionId)}`}
      class="focus-ring flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium transition-colors hover:border-accent/50"
    >
      <Icon name="chat" class="size-4 text-muted" />
      {label}
    </Link>
  );
}
