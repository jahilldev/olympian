import { useCallback, useEffect, useState } from 'preact/hooks';
import { INBOX_POLL_MS, type ApprovalChoice, type InboxItem } from '../model';
import { answerApproval, answerFlowHandover, getInbox } from '../service';
import { useChatChanges } from './use-chat-changes';

type HandoverItem = Extract<InboxItem, { kind: 'handover' }>;

/**
 * What waits on the person, read again whenever the server announces a change and every so
 * often besides, and the answers that can be given without opening the chat or the flow.
 */
export function useInbox() {
  const [items, setItems] = useState<InboxItem[]>([]);

  const refresh = useCallback(async () => {
    const { data } = await getInbox();

    if (data) {
      setItems(data.items);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const poll = setInterval(() => void refresh(), INBOX_POLL_MS);

    return () => clearInterval(poll);
  }, [refresh]);

  useChatChanges((change) => {
    if (change.type !== 'ping') {
      void refresh();
    }
  });

  return {
    items,
    answerApproval: async (sessionId: string, choice: ApprovalChoice) => {
      await answerApproval(sessionId, choice);
      await refresh();
    },
    answerHandover: async (item: HandoverItem, start: boolean) => {
      await answerFlowHandover(item, start);
      await refresh();
    },
  };
}
