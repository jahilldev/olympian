import { Link } from 'wouter-preact';
import type { BrowsePlace, FilePreview as Preview } from '../../model';
import { fileUrl } from '../../service';
import { codeLanguage, linkedAddress, tableDelimiter } from '../../utility/files';
import { pictureFolder } from '../../utility/pictures';
import { Icon } from '../Icon';
import { Markdown } from '../Markdown';
import { CodeView } from './CodeView';
import { TableView } from './TableView';

interface FilePreviewProps {
  /** The browser the file is shown in, where the files its links name open too. */
  place: BrowsePlace;
  filePath: string;
  /** Null while the file loads. */
  preview: Preview | null;
  /** The chat that wrote the file, when one did. */
  sessionId: string | null;
  onDelete: () => void;
}

export function FilePreview({ place, filePath, preview, sessionId, onDelete }: FilePreviewProps) {
  return (
    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-2">
        <a
          href={fileUrl(filePath)}
          download
          class="focus-ring flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-accent/50"
        >
          <Icon name="download" class="size-4" />
          Download
        </a>
        {sessionId && (
          <Link
            href={`/chat/${sessionId}`}
            class="focus-ring flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium transition-colors hover:border-accent/50"
          >
            <Icon name="chat" class="size-4" />
            Chat
          </Link>
        )}
        <button
          type="button"
          class="focus-ring ml-auto flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-danger"
          onClick={onDelete}
        >
          <Icon name="trash" class="size-4" />
          Delete
        </button>
      </div>
      {preview === null && <p class="text-sm text-muted">Opening</p>}
      {preview?.kind === 'none' && (
        <p class="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
          This kind of file cannot be shown here. Download it to open it.
        </p>
      )}
      {preview?.kind === 'markdown' && (
        <div class="rounded-xl border border-line bg-surface px-4 py-3">
          <Markdown
            key={filePath}
            text={preview.text}
            linkAddress={(href) => linkedAddress(place, filePath, href)}
            picturePlace={{ folder: pictureFolder(filePath), documentPath: filePath }}
          />
        </div>
      )}
      {preview?.kind === 'text' && (
        <CodeView text={preview.text} language={codeLanguage(filePath)} />
      )}
      {preview?.kind === 'table' && (
        <TableView text={preview.text} delimiter={tableDelimiter(filePath)} />
      )}
      {preview?.kind === 'pdf' && (
        <object
          data={preview.url}
          type="application/pdf"
          class="h-[75vh] w-full rounded-xl border border-line bg-surface"
          aria-label="The document"
        >
          <p class="px-4 py-10 text-center text-sm text-muted">
            This browser does not show documents in the page. Download it to open it.
          </p>
        </object>
      )}
      {preview?.kind === 'image' && (
        <img src={preview.url} alt="" class="max-w-full self-start rounded-xl border border-line" />
      )}
    </div>
  );
}
