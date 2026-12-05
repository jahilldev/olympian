import { useMemo, useState } from 'preact/hooks';
import type { Session } from '../model';
import { visibleSessions } from '../utility/sessions';
import { useMessageSearch } from './use-message-search';

/** The chat list's own state: what is searched for and the messages that match it, which row shows its actions, which is being renamed. */
export function useSessionList(sessions: Session[]) {
  const [search, setSearch] = useState('');
  const [openSessionId, setOpenSessionId] = useState<string | null>(null);
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const visible = useMemo(() => visibleSessions(sessions, search), [sessions, search]);

  const messageHits = useMessageSearch(search);

  return {
    search,
    messageHits,
    setSearch,
    visible,
    openSessionId,
    renamingSessionId,
    toggleActions: (sessionId: string) =>
      setOpenSessionId((current) => (current === sessionId ? null : sessionId)),
    startRenaming: (sessionId: string) => {
      setOpenSessionId(null);
      setRenamingSessionId(sessionId);
    },
    stopRenaming: () => setRenamingSessionId(null),
    closeActions: () => setOpenSessionId(null),
  };
}
