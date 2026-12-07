import { useCallback, useState } from 'preact/hooks';
import type { ReplyMode } from '../model';

interface ChatModeOptions {
  sessionId: string | null;
  /** The mode the chat opens in: the one its last message was sent with, else its project's. */
  starting: ReplyMode | null;
}

/**
 * How much thinking a chat's messages ask for. A mode picked in a chat holds for every message
 * after it until another is picked; the server keeps it with the next message sent. A chat that
 * has not been started has nowhere to keep it, so it goes with the first message.
 */
export function useChatMode({ sessionId, starting }: ChatModeOptions) {
  const [picked, setPicked] = useState<{ sessionId: string | null; mode: ReplyMode | null } | null>(
    null,
  );
  const mode = picked?.sessionId === sessionId ? picked.mode : starting;

  const pick = useCallback(
    (pickedMode: ReplyMode | null) => setPicked({ sessionId, mode: pickedMode }),
    [sessionId],
  );

  /** Carries the pick over to the chat a first message created. */
  const noteCreated = useCallback(
    (createdId: string) =>
      setPicked((current) =>
        current?.sessionId === null ? { sessionId: createdId, mode: current.mode } : current,
      ),
    [],
  );

  return { mode, pick, noteCreated };
}
