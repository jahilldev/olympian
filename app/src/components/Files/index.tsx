import { useSearchParams } from 'wouter-preact';
import { useFilePreview } from '../../hooks/use-file-preview';
import { useFiles } from '../../hooks/use-files';
import { parentPath } from '../../utility/files';
import { Crumbs } from './Crumbs';
import { FilePreview } from './FilePreview';
import { FileRow } from './FileRow';

export function Files() {
  const [searchParams] = useSearchParams();
  const openFilePath = searchParams.get('file');
  const folderPath = openFilePath ? parentPath(openFilePath) : (searchParams.get('path') ?? '');
  const { listing, error } = useFiles(folderPath);
  const preview = useFilePreview(openFilePath);

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-2xl flex-col gap-4 py-6">
        <Crumbs folderPath={folderPath} openFilePath={openFilePath} />
        {error && <p class="text-sm text-danger">{error}</p>}
        {openFilePath && <FilePreview filePath={openFilePath} preview={preview} />}
        {!openFilePath && listing?.entries.length === 0 && (
          <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
            {folderPath
              ? 'This folder is empty.'
              : 'Nothing here yet. Files Achilles writes to its workspace appear here.'}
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
