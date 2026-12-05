import { Link } from 'wouter-preact';
import { fileName, pathCrumbs } from '../../utility/files';
import { Icon } from '../Icon';

interface CrumbsProps {
  folderPath: string;
  openFilePath: string | null;
}

const CRUMB_CLASS = 'focus-ring rounded-md px-1 py-0.5 hover:text-ink';

export function Crumbs({ folderPath, openFilePath }: CrumbsProps) {
  return (
    <nav class="flex flex-wrap items-center gap-0.5 text-sm text-muted" aria-label="Folder">
      <Link href="/files" class={CRUMB_CLASS}>
        Workspace
      </Link>
      {pathCrumbs(folderPath).map((crumb) => (
        <span key={crumb.path} class="flex items-center gap-0.5">
          <Icon name="chevron" class="size-3" />
          <Link href={`/files?path=${encodeURIComponent(crumb.path)}`} class={CRUMB_CLASS}>
            {crumb.name}
          </Link>
        </span>
      ))}
      {openFilePath && (
        <span class="flex items-center gap-0.5">
          <Icon name="chevron" class="size-3" />
          <span class="px-1 font-medium text-ink">{fileName(openFilePath)}</span>
        </span>
      )}
    </nav>
  );
}
