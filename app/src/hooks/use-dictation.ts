import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { MAX_RECORDING_MS, type SpeechRecognitionLike } from '../model';
import { transcribe } from '../service';
import { recordingAsWav } from '../utility/audio';
import { speechRecognition } from '../utility/speech';

/**
 * Speaking a message instead of typing it. Where the model server transcribes, the microphone is
 * recorded until it is tapped again and the recording is sent there, so the words stay on the
 * user's own machine. Otherwise the browser listens, where it can, and stops at a pause.
 */
export function useDictation(onHeard: (phrase: string) => void, onServer: boolean) {
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const heard = useRef(onHeard);

  heard.current = onHeard;

  const stop = useCallback(() => {
    recognition.current?.stop();

    if (recorder.current?.state === 'recording') {
      recorder.current.stop();
    }
  }, []);

  const record = useCallback(async () => {
    const microphone = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);

    if (!microphone) {
      return;
    }

    const recording: Blob[] = [];
    const mediaRecorder = new MediaRecorder(microphone);
    const limit = setTimeout(() => mediaRecorder.stop(), MAX_RECORDING_MS);

    mediaRecorder.ondataavailable = (event) => recording.push(event.data);
    mediaRecorder.onstop = async () => {
      clearTimeout(limit);
      microphone.getTracks().forEach((track) => track.stop());
      setListening(false);
      setTranscribing(true);

      const phrase = await recordingAsWav(new Blob(recording, { type: mediaRecorder.mimeType }))
        .then(transcribe)
        .catch(() => null);

      setTranscribing(false);

      if (phrase) {
        heard.current(phrase);
      }
    };
    recorder.current = mediaRecorder;
    mediaRecorder.start();
    setListening(true);
  }, []);

  const listen = useCallback(() => {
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

  return {
    supported: onServer ? 'mediaDevices' in navigator : speechRecognition() !== null,
    listening,
    transcribing,
    start: onServer ? record : listen,
    stop,
  };
}
