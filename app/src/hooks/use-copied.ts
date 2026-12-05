import { useCallback, useState } from 'preact/hooks';
import { COPIED_NOTICE_MS } from '../model';

/** Copies a message's text and remembers, for a moment, which message it was. */
export function useCopied() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copy = useCallback(async (messageId: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(messageId);
    setTimeout(
      () => setCopiedId((current) => (current === messageId ? null : current)),
      COPIED_NOTICE_MS,
    );
  }, []);

  return { copiedId, copy };
}
