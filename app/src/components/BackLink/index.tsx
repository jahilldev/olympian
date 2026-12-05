import { Link } from 'wouter-preact';
import { Icon } from '../Icon';

interface BackLinkProps {
  href: string;
  label: string;
}

export function BackLink({ href, label }: BackLinkProps) {
  return (
    <Link
      href={href}
      class="focus-ring -ml-1 flex items-center gap-0.5 self-start rounded-md py-0.5 pr-2 text-sm text-muted hover:text-ink"
    >
      <Icon name="back" class="size-4" />
      {label}
    </Link>
  );
}
