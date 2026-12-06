import { Link } from 'wouter-preact';
import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';

interface NavLinkProps {
  href: string;
  icon: IconName;
  label: string;
  active: boolean;
  /** How many things behind the link want attention; none is shown as nothing. */
  count?: number;
}

export function NavLink({ href, icon, label, active, count = 0 }: NavLinkProps) {
  return (
    <Link
      href={href}
      class={`focus-ring flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-raised ${
        active ? 'bg-raised text-ink' : 'text-ink/80'
      }`}
    >
      <Icon name={icon} class="size-[18px] text-muted" />
      {label}
      {count > 0 && (
        <span class="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
