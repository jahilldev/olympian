import { useCallback, useEffect, useState } from 'preact/hooks';
import { errorMessage, getThinking, saveThinking } from '../service';

/**
 * Whether the local model rereads its earlier turns' thinking. Changing it restarts the
 * assistant, so it is refused while a reply is being written, and that refusal is shown.
 */
export function useThinking() {
  const [keepEarlierThinking, setKeepEarlierThinking] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getThinking().then(({ data }) => {
      if (data) {
        setKeepEarlierThinking(data.keepEarlierThinking);
      }
    });
  }, []);

  const toggle = useCallback(async () => {
    if (keepEarlierThinking === null) {
      return;
    }

    setSaving(true);

    const { data, error: saveError } = await saveThinking(!keepEarlierThinking);

    setSaving(false);
    setError(data ? null : errorMessage(saveError));

    if (data) {
      setKeepEarlierThinking(data.keepEarlierThinking);
    }
  }, [keepEarlierThinking]);

  return { keepEarlierThinking, saving, error, toggle };
}
