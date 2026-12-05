import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Character } from '../model';
import { errorMessage, getCharacter, resetCharacter, saveCharacter } from '../service';

/** How the assistant is told to be, and changing it. */
export function useCharacter() {
  const [character, setCharacter] = useState<Character | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const take = useCallback((result: { data?: Character; error?: unknown }) => {
    setSaving(false);

    if (result.data) {
      setCharacter(result.data);
      setText(result.data.text);
      setError(null);
    } else {
      setError(errorMessage(result.error));
    }
  }, []);

  useEffect(() => {
    void getCharacter().then(take);
  }, [take]);

  const save = useCallback(async () => {
    setSaving(true);
    take(await saveCharacter(text));
  }, [text, take]);

  const reset = useCallback(async () => {
    setSaving(true);
    take(await resetCharacter());
  }, [take]);

  return {
    character,
    text,
    setText,
    error,
    saving,
    unsaved: character !== null && text.trim() !== character.text,
    save,
    reset,
  };
}
