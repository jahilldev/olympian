import { useEffect, useRef } from 'preact/hooks';

/**
 * A ref for a scrolling box that follows its growing content to the end while `following`,
 * unless the reader has scrolled back to read something earlier.
 */
export function useStickToEnd<Box extends HTMLElement>(content: string, following: boolean) {
  const box = useRef<Box>(null);
  const atEnd = useRef(true);

  useEffect(() => {
    if (following && atEnd.current && box.current) {
      box.current.scrollTop = box.current.scrollHeight;
    }
  }, [content, following]);

  const onScroll = () => {
    const element = box.current;

    atEnd.current =
      !element || element.scrollHeight - element.scrollTop - element.clientHeight < 24;
  };

  return { box, onScroll };
}
