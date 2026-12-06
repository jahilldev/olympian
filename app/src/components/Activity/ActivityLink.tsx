import { Link } from 'wouter-preact';
import type { ActivityEntry } from '../../model';
import { activityLink } from '../../utility/activity';

/** The way from an entry to the chat or the scheduled task behind it, when there is one. */
export function ActivityLink({ entry }: { entry: ActivityEntry }) {
  const link = activityLink(entry);

  return link ? (
    <Link href={link.href} class="text-accent">
      {link.label}
    </Link>
  ) : null;
}
