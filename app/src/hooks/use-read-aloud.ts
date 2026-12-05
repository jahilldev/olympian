import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { speak } from '../service';
import { spokenText } from '../utility/speech';

/**
 * Reading one message aloud at a time: in the model server's voice where it has one, else in the
 * device's own. Tapping the message being read stops it.
 */
export function useReadAloud(onServer: boolean) {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const request = useRef<AbortController | null>(null);
  const deviceSpeaks = 'speechSynthesis' in window;

  const silence = useCallback(() => {
    request.current?.abort();
    player.current?.pause();
    player.current = null;

    if (deviceSpeaks) {
      speechSynthesis.cancel();
    }
  }, [deviceSpeaks]);

  const speakOnDevice = useCallback(
    (messageId: string, words: string) => {
      if (!deviceSpeaks) {
        setSpeakingId(null);

        return;
      }

      const utterance = new SpeechSynthesisUtterance(words);

      utterance.onend = () => setSpeakingId((current) => (current === messageId ? null : current));
      utterance.onerror = utterance.onend;
      speechSynthesis.speak(utterance);
    },
    [deviceSpeaks],
  );

  const speakOnServer = useCallback(
    async (messageId: string, words: string) => {
      const controller = new AbortController();

      request.current = controller;

      const audio = await speak(words, controller.signal);

      if (controller.signal.aborted) {
        return;
      }

      if (!audio) {
        speakOnDevice(messageId, words);

        return;
      }

      const audioUrl = URL.createObjectURL(audio);
      const audioPlayer = new Audio(audioUrl);
      const finish = () => {
        URL.revokeObjectURL(audioUrl);
        setSpeakingId((current) => (current === messageId ? null : current));
      };

      audioPlayer.onended = finish;
      audioPlayer.onerror = finish;
      player.current = audioPlayer;
      void audioPlayer.play().catch(finish);
    },
    [speakOnDevice],
  );

  const toggle = useCallback(
    (messageId: string, markdown: string) => {
      silence();

      if (speakingId === messageId) {
        setSpeakingId(null);

        return;
      }

      setSpeakingId(messageId);

      if (onServer) {
        void speakOnServer(messageId, spokenText(markdown));
      } else {
        speakOnDevice(messageId, spokenText(markdown));
      }
    },
    [speakingId, onServer, silence, speakOnServer, speakOnDevice],
  );

  useEffect(() => silence, [silence]);

  return { supported: onServer || deviceSpeaks, speakingId, toggle };
}
