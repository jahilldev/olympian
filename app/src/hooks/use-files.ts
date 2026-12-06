import { useCallback, useEffect, useState } from 'preact/hooks';
import type { FileListing } from '../model';
import { deleteFile, errorMessage, listFiles, uploadFiles } from '../service';

/** What a workspace folder holds (null while it loads), and adding to it or deleting from it. */
export function useFiles(path: string) {
  const [listing, setListing] = useState<FileListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const refresh = useCallback(async () => {
    const { data, error: listError } = await listFiles(path);

    if (data) {
      setListing(data);
      setError(null);
    } else {
      setError(errorMessage(listError));
    }
  }, [path]);

  useEffect(() => {
    setListing(null);
    setError(null);
    void refresh();
  }, [refresh]);

  const upload = useCallback(
    async (files: File[]) => {
      setUploading(true);

      const savedEntries = await uploadFiles(path, files);

      setUploading(false);

      if (!savedEntries) {
        setError('That could not be uploaded. Files can be up to 50 MB each.');

        return;
      }

      await refresh();
    },
    [path, refresh],
  );

  /**
   * Deletes a file and resolves true when it is gone. The folder is read again: the file's own
   * folder is the one on screen once it closes, so nothing else would take it off the list.
   */
  const remove = useCallback(
    async (filePath: string): Promise<boolean> => {
      const { error: deleteError } = await deleteFile(filePath);

      if (deleteError) {
        setError(errorMessage(deleteError));

        return false;
      }

      await refresh();

      return true;
    },
    [refresh],
  );

  return { listing, error, uploading, upload, remove };
}
