import { Link } from 'wouter-preact';
import type { BrowsePlace, FileEntry } from '../../model';
import { browseAddress, fileSize } from '../../utility/files';
import { shortAge } from '../../utility/time';
import { Icon } from '../Icon';

interface FileRowProps {
  place: BrowsePlace;
  entry: FileEntry;
}

export function FileRow({ place, entry }: FileRowProps) {
  return (
    <li>
      <Link
        href={browseAddress(place, entry.directory ? { folder: entry.path } : { file: entry.path })}
        class="focus-ring flex items-center gap-3 px-4 py-3 text-[15px] transition-colors hover:bg-raised"
      >
        <Icon
          name={entry.directory ? 'folder' : 'file'}
          class={`size-5 shrink-0 ${entry.directory ? 'text-accent' : 'text-muted'}`}
        />
        <span class="min-w-0 flex-1 truncate">{entry.name}</span>
        {entry.sessionId && (
          <span class="flex shrink-0 items-center" title="Written in a chat">
            <Icon name="chat" class="size-3.5 text-muted" />
          </span>
        )}
        <span class="shrink-0 text-xs text-muted">
          {!entry.directory && `${fileSize(entry.size)} · `}
          {shortAge(entry.modifiedAt)}
        </span>
        {entry.directory && <Icon name="chevron" class="size-4 shrink-0 text-muted" />}
      </Link>
    </li>
  );
}
