import { useCallback, useEffect, useState } from 'preact/hooks';
import { CLOUD_SEARCH_DELAY_MS, type CloudModel } from '../model';
import {
  errorMessage,
  getCloudCredit,
  removeCloudKey,
  saveCloudKey,
  searchCloudModels,
  shortlistCloudModel,
  unlistCloudModel,
} from '../service';

/**
 * OpenRouter in the settings: its key, the credit left, and the catalogue to search and pick a
 * shortlist from. `onChanged` is told after each change, to read the models again.
 */
export function useCloudModels(connected: boolean, onChanged: () => void) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CloudModel[] | null>(null);
  const [credit, setCredit] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const searchText = query.trim();

  useEffect(() => {
    if (!connected || searchText === '') {
      setResults(null);

      return;
    }

    let current = true;
    const timer = setTimeout(async () => {
      const { data, error: searchError } = await searchCloudModels(searchText);

      if (current) {
        setResults(data ?? []);
        setError(data ? null : errorMessage(searchError));
      }
    }, CLOUD_SEARCH_DELAY_MS);

    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [connected, searchText]);

  useEffect(() => {
    if (!connected) {
      setCredit(null);

      return;
    }

    void getCloudCredit().then(({ data }) => setCredit(data?.remaining ?? null));
  }, [connected]);

  /** Runs one change and has the models read again; resolves true when it was accepted. */
  const change = useCallback(
    async (request: () => Promise<{ error?: unknown }>): Promise<boolean> => {
      setSaving(true);

      const { error: changeError } = await request();

      setSaving(false);
      setError(changeError ? errorMessage(changeError) : null);
      onChanged();

      return !changeError;
    },
    [onChanged],
  );

  return {
    query,
    setQuery,
    /** Null until something is searched for. */
    results,
    /** US dollars left at OpenRouter; null when it is not known. */
    credit,
    error,
    saving,
    saveKey: (key: string) => change(() => saveCloudKey(key)),
    removeKey: () => change(() => removeCloudKey()),
    shortlist: (modelId: string) => change(() => shortlistCloudModel(modelId)),
    unlist: (modelId: string) => change(() => unlistCloudModel(modelId)),
  };
}
