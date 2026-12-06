import { useEffect, useState } from 'preact/hooks';

/** Whether `signature` has stayed the same for `delayMs`: false again the moment it changes. */
export function useSettled(signature: string, delayMs: number): boolean {
  const [settledSignature, setSettledSignature] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSettledSignature(signature), delayMs);

    return () => clearTimeout(timer);
  }, [signature, delayMs]);

  return settledSignature === signature;
}
