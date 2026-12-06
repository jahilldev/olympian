import { useEffect, useRef, useState } from 'preact/hooks';
import { nextShownLength } from '../utility/smooth-text';

/**
 * A text that arrives in bursts, shown as a steady flow: each frame reveals a little more of
 * it. Text that was already there when this began is shown at once, so a reply rejoined
 * half-way is not typed out again, and so is everything when motion is to be reduced.
 */
export function useSmoothText(arrivedText: string, flowing: boolean): string {
  const [shownText, setShownText] = useState(arrivedText);
  const latest = useRef({ arrivedText, shownText });

  latest.current = { arrivedText, shownText };

  const smooth = flowing && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behind = smooth && shownText !== arrivedText;

  useEffect(() => {
    if (!behind) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const { arrivedText: target, shownText: shown } = latest.current;

      setShownText(target.slice(0, nextShownLength(shown, target)));
    });

    return () => cancelAnimationFrame(frame);
  }, [behind, shownText]);

  return smooth ? shownText : arrivedText;
}
