import { useEffect, useState } from 'preact/hooks';
import type { Voice } from '../model';
import { getVoice } from '../service';

const PHONE_ONLY: Voice = { transcription: false, speech: false };

/** Which of listening and speaking the model server does. Until it answers, the phone does both. */
export function useVoice(): Voice {
  const [voice, setVoice] = useState<Voice>(PHONE_ONLY);

  useEffect(() => {
    void getVoice()
      .then(({ data }) => setVoice(data ?? PHONE_ONLY))
      .catch(() => undefined);
  }, []);

  return voice;
}
