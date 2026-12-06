import { Link } from 'wouter-preact';
import { useFilePreview } from '../../hooks/use-file-preview';
import { WORKSPACE_PLACE } from '../../model';
import { browseAddress, fileName } from '../../utility/files';

interface WorkspaceImageProps {
  /** A workspace path. */
  imagePath: string;
}

/** A picture the reply saved or made, shown in the reply; it opens in the file browser. */
export function WorkspaceImage({ imagePath }: WorkspaceImageProps) {
  const preview = useFilePreview(imagePath);

  return (
    <Link
      href={browseAddress(WORKSPACE_PLACE, { file: imagePath })}
      class="focus-ring block self-start overflow-hidden rounded-xl border border-line bg-raised"
      aria-label={fileName(imagePath)}
    >
      {preview?.kind === 'image' ? (
        <img src={preview.url} alt={fileName(imagePath)} class="max-h-72 max-w-full" />
      ) : (
        <span class="block h-40 w-56 max-w-full" />
      )}
    </Link>
  );
}
