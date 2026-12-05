import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Session } from '../model';
import { deleteSession, listSessions } from '../service';

export function useSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);

  const refresh = useCallback(async () => {
    const { data } = await listSessions().catch(() => ({ data: undefined }));

    if (data) {
      setSessions(data);
    }
  }, []);

  const remove = useCallback(
    async (sessionId: string) => {
      setSessions((current) => current.filter((session) => session.id !== sessionId));
      await deleteSession(sessionId);
      await refresh();
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { sessions, refresh, remove };
}
