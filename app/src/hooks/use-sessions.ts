import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Session, SessionChanges } from '../model';
import {
  deleteSession,
  duplicateSession,
  errorMessage,
  listSessions,
  updateSession,
} from '../service';
import { useChatChanges } from './use-chat-changes';

export function useSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data } = await listSessions().catch(() => ({ data: undefined }));

    if (data) {
      setSessions(data);
    }
  }, []);

  const remove = useCallback(
    async (sessionId: string) => {
      setSessions((current) => current.filter((session) => session.id !== sessionId));
      setError(null);

      const { error: deleteError } = await deleteSession(sessionId);

      // A chat that could not be deleted comes back with the refresh; this says why.
      if (deleteError) {
        setError(errorMessage(deleteError));
      }

      await refresh();
    },
    [refresh],
  );

  /** Renames or pins a session; the list shows the change at once and settles on the server's answer. */
  const update = useCallback(
    async (sessionId: string, changes: SessionChanges) => {
      setSessions((current) =>
        current.map((session) => (session.id === sessionId ? { ...session, ...changes } : session)),
      );
      await updateSession(sessionId, changes);
      await refresh();
    },
    [refresh],
  );

  /** Copies a session and resolves with the copy's id, or null when it could not be made. */
  const duplicate = useCallback(
    async (sessionId: string): Promise<string | null> => {
      const { data } = await duplicateSession(sessionId);

      await refresh();

      return data?.id ?? null;
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useChatChanges((change) => {
    if (change.type !== 'ping') {
      void refresh();
    }
  });

  return { sessions, error, refresh, remove, update, duplicate };
}
