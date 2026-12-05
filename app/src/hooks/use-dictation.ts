import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { SpeechRecognitionLike } from '../model';
import { speechRecognition } from '../utility/speech';

/**
 * Speaking a message instead of typing it, where the browser can listen. Each phrase heard is
 * handed to `onHeard`; listening ends by itself at a pause.
 */
export function useDictation(onHeard: (phrase: string) => void) {
  const [listening, setListening] = useState(false);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const heard = useRef(onHeard);

  heard.current = onHeard;

  const stop = useCallback(() => recognition.current?.stop(), []);

  const start = useCallback(() => {
    const Recognition = speechRecognition();

    if (!Recognition) {
      return;
    }

    const listener = new Recognition();

    listener.lang = navigator.language;
    listener.interimResults = false;
    listener.continuous = false;
    listener.onresult = (event) => {
      const phrase = Array.from(event.results, (result) => result[0]?.transcript ?? '').join(' ');

      heard.current(phrase.trim());
    };
    listener.onend = () => setListening(false);
    listener.onerror = () => setListening(false);
    recognition.current = listener;
    listener.start();
    setListening(true);
  }, []);

  useEffect(() => stop, [stop]);

  return { supported: speechRecognition() !== null, listening, start, stop };
}
