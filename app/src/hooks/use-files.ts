import { useEffect, useState } from 'preact/hooks';
import type { FileListing } from '../model';
import { errorMessage, listFiles } from '../service';

/** What a workspace folder holds; null while it loads. */
export function useFiles(path: string) {
  const [listing, setListing] = useState<FileListing | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;

    setListing(null);
    setError(null);

    void listFiles(path).then(({ data, error: listError }) => {
      if (!current) {
        return;
      }

      if (data) {
        setListing(data);
      } else {
        setError(errorMessage(listError));
      }
    });

    return () => {
      current = false;
    };
  }, [path]);

  return { listing, error };
}
