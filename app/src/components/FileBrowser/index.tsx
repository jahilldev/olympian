import { useRef } from 'preact/hooks';
import { useLocation, useSearchParams } from 'wouter-preact';
import { useFilePreview } from '../../hooks/use-file-preview';
import { useFiles } from '../../hooks/use-files';
import type { BrowsePlace } from '../../model';
import { browseAddress, parentPath } from '../../utility/files';
import { Icon } from '../Icon';
import { Crumbs } from './Crumbs';
import { FilePreview } from './FilePreview';
import { FileRow } from './FileRow';

interface FileBrowserProps {
  place: BrowsePlace;
  /** What the browser's top folder is called: the workspace, or a project. */
  rootLabel: string;
  /** What an empty top folder says. */
  emptyText: string;
}

/** A workspace folder to look through: its folders and files, and one file opened to read. */
export function FileBrowser({ place, rootLabel, emptyText }: FileBrowserProps) {
  const [searchParams] = useSearchParams();
  const [, navigate] = useLocation();
  const filePicker = useRef<HTMLInputElement>(null);
  const openFilePath = searchParams.get('file');
  const folderPath = openFilePath
    ? parentPath(openFilePath)
    : (searchParams.get('path') ?? place.rootPath);
  const { listing, error, uploading, upload, remove } = useFiles(folderPath);
  const preview = useFilePreview(openFilePath);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <div class="min-w-0 flex-1">
          <Crumbs
            place={place}
            rootLabel={rootLabel}
            folderPath={folderPath}
            openFilePath={openFilePath}
          />
        </div>
        {!openFilePath && (
          <>
            <input
              ref={filePicker}
              type="file"
              multiple
              class="hidden"
              onChange={(event) => {
                void upload([...(event.currentTarget.files ?? [])]);
                event.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              class="focus-ring flex shrink-0 items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-accent/50 disabled:opacity-50"
              disabled={uploading}
              onClick={() => filePicker.current?.click()}
            >
              <Icon name="upload" class="size-4" />
              {uploading ? 'Uploading' : 'Upload'}
            </button>
          </>
        )}
      </div>
      {error && <p class="text-sm text-danger">{error}</p>}
      {openFilePath && (
        <FilePreview
          place={place}
          filePath={openFilePath}
          preview={preview}
          sessionId={
            listing?.entries.find((entry) => entry.path === openFilePath)?.sessionId ?? null
          }
          onDelete={async () =>
            (await remove(openFilePath)) && navigate(browseAddress(place, { folder: folderPath }))
          }
        />
      )}
      {!openFilePath && listing?.entries.length === 0 && (
        <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
          {folderPath === place.rootPath ? emptyText : 'This folder is empty.'}
        </p>
      )}
      {!openFilePath && (
        <ul class="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface empty:hidden">
          {(listing?.entries ?? []).map((entry) => (
            <FileRow key={entry.path} place={place} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
}
