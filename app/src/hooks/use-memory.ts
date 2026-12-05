import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Memory, MemoryStoreName } from '../model';
import { errorMessage, getMemory, saveMemory } from '../service';

/** What Achilles remembers between chats, and changing it. */
export function useMemory() {
  const [memory, setMemory] = useState<Memory | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getMemory().then(({ data, error: readError }) => {
      if (data) {
        setMemory(data);
      } else {
        setError(errorMessage(readError));
      }
    });
  }, []);

  const save = useCallback(async (store: MemoryStoreName, entries: string[]) => {
    const { data, error: saveError } = await saveMemory(store, entries);

    if (data) {
      setMemory(data);
      setError(null);
    } else {
      setError(errorMessage(saveError));
    }
  }, []);

  return { memory, error, save };
}
