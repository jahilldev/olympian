import { Link } from 'wouter-preact';
import type { FileEntry } from '../../model';
import { fileSize } from '../../utility/files';
import { shortAge } from '../../utility/time';
import { Icon } from '../Icon';

interface FileRowProps {
  entry: FileEntry;
}

export function FileRow({ entry }: FileRowProps) {
  const location = entry.directory
    ? `/files?path=${encodeURIComponent(entry.path)}`
    : `/files?file=${encodeURIComponent(entry.path)}`;

  return (
    <li>
      <Link
        href={location}
        class="focus-ring flex items-center gap-3 px-4 py-3 text-[15px] transition-colors hover:bg-raised"
      >
        <Icon
          name={entry.directory ? 'folder' : 'file'}
          class={`size-5 shrink-0 ${entry.directory ? 'text-accent' : 'text-muted'}`}
        />
        <span class="min-w-0 flex-1 truncate">{entry.name}</span>
        <span class="shrink-0 text-xs text-muted">
          {!entry.directory && `${fileSize(entry.size)} · `}
          {shortAge(entry.modifiedAt)}
        </span>
        {entry.directory && <Icon name="chevron" class="size-4 shrink-0 text-muted" />}
      </Link>
    </li>
  );
}
