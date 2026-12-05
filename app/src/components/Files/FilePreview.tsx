import type { FilePreview as Preview } from '../../model';
import { fileUrl } from '../../service';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';

interface FilePreviewProps {
  filePath: string;
  /** Null while the file loads. */
  preview: Preview | null;
}

export function FilePreview({ filePath, preview }: FilePreviewProps) {
  return (
    <div class="flex flex-col gap-3">
      <a
        href={fileUrl(filePath)}
        download
        class="focus-ring flex items-center gap-1.5 self-start rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-accent/50"
      >
        <Icon name="download" class="size-4" />
        Download
      </a>
      {preview === null && <p class="text-sm text-muted">Opening</p>}
      {preview?.kind === 'none' && (
        <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
          This kind of file cannot be shown here. Download it to open it.
        </p>
      )}
      {preview?.kind === 'markdown' && (
        <div class="rounded-xl border border-line bg-surface px-4 py-3">
          <Markdown text={preview.text} />
        </div>
      )}
      {preview?.kind === 'text' && (
        <pre class="overflow-x-auto rounded-xl border border-line bg-surface px-4 py-3 font-mono text-xs leading-5">
          {preview.text}
        </pre>
      )}
      {preview?.kind === 'image' && (
        <img src={preview.url} alt="" class="max-w-full self-start rounded-xl border border-line" />
      )}
    </div>
  );
}
