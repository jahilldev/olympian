import { Link } from 'wouter-preact';
import type { BrowsePlace } from '../../model';
import { browseAddress, fileName, pathCrumbs } from '../../utility/files';
import { Icon } from '../Icon';

interface CrumbsProps {
  place: BrowsePlace;
  rootLabel: string;
  folderPath: string;
  openFilePath: string | null;
}

const CRUMB_CLASS = 'focus-ring rounded-md px-1 py-0.5 hover:text-ink';

export function Crumbs({ place, rootLabel, folderPath, openFilePath }: CrumbsProps) {
  return (
    <nav class="flex flex-wrap items-center gap-0.5 text-sm text-muted" aria-label="Folder">
      <Link href={browseAddress(place, { folder: place.rootPath })} class={CRUMB_CLASS}>
        {rootLabel}
      </Link>
      {pathCrumbs(folderPath, place.rootPath).map((crumb) => (
        <span key={crumb.path} class="flex items-center gap-0.5">
          <Icon name="chevron" class="size-3" />
          <Link href={browseAddress(place, { folder: crumb.path })} class={CRUMB_CLASS}>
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
