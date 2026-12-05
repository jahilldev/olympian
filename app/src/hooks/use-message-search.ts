import { useEffect, useState } from 'preact/hooks';
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_LENGTH, type SearchHit } from '../model';
import { searchMessages } from '../service';

/** Messages whose text holds the search words, looked up a moment after typing stops. */
export function useMessageSearch(search: string): SearchHit[] {
  const [hits, setHits] = useState<SearchHit[]>([]);
  const searchWords = search.trim();

  useEffect(() => {
    if (searchWords.length < SEARCH_MIN_LENGTH) {
      setHits([]);

      return;
    }

    let superseded = false;
    const timer = setTimeout(async () => {
      const { data } = await searchMessages(searchWords).catch(() => ({ data: undefined }));

      if (!superseded) {
        setHits(data ?? []);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      superseded = true;
      clearTimeout(timer);
    };
  }, [searchWords]);

  return hits;
}
