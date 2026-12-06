import { useCallback, useState } from 'preact/hooks';

interface ChatApprovalOptions {
  sessionId: string | null;
  /** What the server holds for the chat; false for one that has not been started. */
  stored: boolean;
  onChange: (sessionId: string, approvesUnasked: boolean) => void;
}

/**
 * Whether a chat approves what the assistant asks to do by itself. A chat that has not been
 * started has nowhere to keep the choice, so it is held here and goes with the first message.
 */
export function useChatApproval({ sessionId, stored, onChange }: ChatApprovalOptions) {
  const [choice, setChoice] = useState<{ sessionId: string | null; on: boolean } | null>(null);
  const approvesUnasked = choice?.sessionId === sessionId ? choice.on : stored;

  const toggle = useCallback(() => {
    setChoice({ sessionId, on: !approvesUnasked });

    if (sessionId) {
      onChange(sessionId, !approvesUnasked);
    }
  }, [sessionId, approvesUnasked, onChange]);

  /** Carries the choice over to the chat a first message created, until the server's answer is in. */
  const noteCreated = useCallback(
    (createdId: string) =>
      setChoice((current) =>
        current?.sessionId === null ? { sessionId: createdId, on: current.on } : current,
      ),
    [],
  );

  return { approvesUnasked, toggle, noteCreated };
}
