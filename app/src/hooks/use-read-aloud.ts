import { useCallback, useEffect, useState } from 'preact/hooks';
import { spokenText } from '../utility/speech';

/** Reading one message aloud at a time, in the device's own voice. */
export function useReadAloud() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const supported = 'speechSynthesis' in window;

  const toggle = useCallback(
    (messageId: string, markdown: string) => {
      speechSynthesis.cancel();

      if (speakingId === messageId) {
        setSpeakingId(null);

        return;
      }

      const utterance = new SpeechSynthesisUtterance(spokenText(markdown));

      utterance.onend = () => setSpeakingId((current) => (current === messageId ? null : current));
      utterance.onerror = utterance.onend;
      speechSynthesis.speak(utterance);
      setSpeakingId(messageId);
    },
    [speakingId],
  );

  useEffect(() => () => (supported ? speechSynthesis.cancel() : undefined), [supported]);

  return { supported, speakingId, toggle };
}
