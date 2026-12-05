import { Link } from 'wouter-preact';
import { fileName } from '../../utility/files';
import { Icon } from '../Icon';

interface FileChipsProps {
  /** Workspace paths. */
  files: string[];
  /** Given when a chip can be taken away, as in the composer. */
  onRemove?: (path: string) => void;
}

const CHIP_CLASS =
  'flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-surface py-1 pr-2.5 pl-2 text-xs';

/** Workspace files as chips: each opens the file, or is removable while a message is being written. */
export function FileChips({ files, onRemove }: FileChipsProps) {
  if (files.length === 0) {
    return null;
  }

  return (
    <ul class="flex flex-wrap gap-1.5">
      {files.map((path) => (
        <li key={path} class="max-w-full">
          {onRemove ? (
            <span class={CHIP_CLASS}>
              <Icon name="file" class="size-3.5 shrink-0 text-muted" />
              <span class="truncate">{fileName(path)}</span>
              <button
                type="button"
                class="focus-ring -mr-1 rounded p-0.5 text-muted hover:text-ink"
                aria-label={`Remove ${fileName(path)}`}
                onClick={() => onRemove(path)}
              >
                <Icon name="close" class="size-3" />
              </button>
            </span>
          ) : (
            <Link
              href={`/files?file=${encodeURIComponent(path)}`}
              class={`focus-ring ${CHIP_CLASS} transition-colors hover:border-accent/50`}
            >
              <Icon name="file" class="size-3.5 shrink-0 text-accent" />
              <span class="truncate">{fileName(path)}</span>
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
