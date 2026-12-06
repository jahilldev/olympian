import { useEffect, useState } from 'preact/hooks';
import { IMAGE_FILE_TYPES, PDF_FILE_TYPE, PREVIEW_TEXT_LIMIT, type FilePreview } from '../model';
import { getFileContent } from '../service';
import { fileExtension, previewKind } from '../utility/files';

/** A workspace file as something the app can show; null while it loads or when none is open. */
export function useFilePreview(filePath: string | null) {
  const [preview, setPreview] = useState<FilePreview | null>(null);

  useEffect(() => {
    setPreview(null);

    if (!filePath) {
      return;
    }

    const kind = previewKind(filePath);

    if (kind === 'none') {
      setPreview({ kind });

      return;
    }

    const loading = new AbortController();
    let objectUrl: string | null = null;

    void getFileContent(filePath, loading.signal)
      .then(async (content) => {
        if (kind === 'image' || kind === 'pdf') {
          // The server sends every file untyped, so its type is restored from its name.
          const type = kind === 'pdf' ? PDF_FILE_TYPE : IMAGE_FILE_TYPES[fileExtension(filePath)];

          objectUrl = URL.createObjectURL(new Blob([content], { type }));
          setPreview({ kind, url: objectUrl });

          return;
        }

        setPreview({ kind, text: (await content.text()).slice(0, PREVIEW_TEXT_LIMIT) });
      })
      .catch(() => {
        if (!loading.signal.aborted) {
          setPreview({ kind: 'none' });
        }
      });

    return () => {
      loading.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [filePath]);

  return preview;
}
