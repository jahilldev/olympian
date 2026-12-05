import { useRef } from 'preact/hooks';
import { useLocation, useSearchParams } from 'wouter-preact';
import { useFilePreview } from '../../hooks/use-file-preview';
import { useFiles } from '../../hooks/use-files';
import { parentPath } from '../../utility/files';
import { Icon } from '../Icon';
import { Crumbs } from './Crumbs';
import { FilePreview } from './FilePreview';
import { FileRow } from './FileRow';

export function Files() {
  const [searchParams] = useSearchParams();
  const [, navigate] = useLocation();
  const filePicker = useRef<HTMLInputElement>(null);
  const openFilePath = searchParams.get('file');
  const folderPath = openFilePath ? parentPath(openFilePath) : (searchParams.get('path') ?? '');
  const { listing, error, uploading, upload, remove } = useFiles(folderPath);
  const preview = useFilePreview(openFilePath);

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <div class="flex items-center gap-3">
          <div class="min-w-0 flex-1">
            <Crumbs folderPath={folderPath} openFilePath={openFilePath} />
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
            filePath={openFilePath}
            preview={preview}
            onDelete={async () =>
              (await remove(openFilePath)) &&
              navigate(folderPath ? `/files?path=${encodeURIComponent(folderPath)}` : '/files')
            }
          />
        )}
        {!openFilePath && listing?.entries.length === 0 && (
          <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
            {folderPath
              ? 'This folder is empty.'
              : 'Nothing here yet. Files you send and files Achilles writes appear here.'}
          </p>
        )}
        {!openFilePath && (
          <ul class="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface empty:hidden">
            {(listing?.entries ?? []).map((entry) => (
              <FileRow key={entry.path} entry={entry} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
