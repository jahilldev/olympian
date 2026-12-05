import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Connection, ConnectionInput } from '../model';
import { addConnection, errorMessage, listConnections, removeConnection } from '../service';

/** The outside services the assistant can use, and connecting or removing one. */
export function useConnections() {
  const [connections, setConnections] = useState<Connection[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const take = useCallback((result: { data?: Connection[]; error?: unknown }): boolean => {
    setWorking(false);

    if (result.data) {
      setConnections(result.data);
      setError(null);

      return true;
    }

    setError(errorMessage(result.error));

    return false;
  }, []);

  useEffect(() => {
    void listConnections().then(take);
  }, [take]);

  /** Resolves true when the service answered and was connected. */
  const add = useCallback(
    async (connection: ConnectionInput) => {
      setWorking(true);

      return take(await addConnection(connection));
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

  return { connections, error, working, add, remove };
}
