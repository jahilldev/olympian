import { Link } from 'wouter-preact';
import { Icon } from '../Icon';
import type { IconName } from '../Icon/paths';

interface SettingsLinkProps {
  href: string;
  icon: IconName;
  title: string;
  description: string;
}

export function SettingsLink({ href, icon, title, description }: SettingsLinkProps) {
  return (
    <Link
      href={href}
      class="focus-ring flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-accent/50"
    >
      <Icon name={icon} class="size-5 shrink-0 text-muted" />
      <div class="min-w-0 flex-1">
        <p class="text-[15px] font-medium">{title}</p>
        <p class="text-sm text-muted">{description}</p>
      </div>
      <Icon name="chevron" class="size-4 shrink-0 text-muted" />
    </Link>
  );
}
