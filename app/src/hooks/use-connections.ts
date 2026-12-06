import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Connection, ConnectionChange, ConnectionInput, ConnectionSuggestion } from '../model';
import {
  addConnection,
  changeConnection,
  errorMessage,
  listConnections,
  listConnectionSuggestions,
  removeConnection,
} from '../service';

/** The outside services the assistant can use, and connecting, switching or removing one. */
export function useConnections() {
  const [connections, setConnections] = useState<Connection[] | null>(null);
  const [suggestions, setSuggestions] = useState<ConnectionSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const take = useCallback((result: { data?: Connection[]; error?: unknown }): boolean => {
    setWorking(false);

    if (result.data) {
      setConnections(result.data);
      setError(null);
      // What is connected is no longer suggested, and what was removed is again.
      void listConnectionSuggestions().then(({ data }) => setSuggestions(data ?? []));

      return true;
    }

    setError(errorMessage(result.error));

    return false;
  }, []);

  const reload = useCallback(() => void listConnections().then(take), [take]);

  useEffect(reload, [reload]);

  /** Resolves true when the service answered and was connected. */
  const add = useCallback(
    async (connection: ConnectionInput) => {
      setWorking(true);

      return take(await addConnection(connection));
    },
    [take],
  );

  const change = useCallback(
    async (name: string, connectionChange: ConnectionChange) => {
      setWorking(true);
      take(await changeConnection(name, connectionChange));
    },
    [take],
  );

  const remove = useCallback(
    async (name: string) => {
      setWorking(true);
      take(await removeConnection(name));
    },
    [take],
  );

  return { connections, suggestions, error, working, add, change, remove, reload };
}
