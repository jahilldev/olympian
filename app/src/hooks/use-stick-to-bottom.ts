import { useCallback, useEffect, useRef } from 'preact/hooks';
import { STICK_TO_BOTTOM_PX } from '../model';

/**
 * Keeps a scrolling chat at its end while what it holds grows, for as long as the reader is at
 * the end. Scrolling up to read lets go; scrolling back down, or `toEnd`, takes hold again.
 * It follows the content's size, not each change to the reply, so it keeps pace with words
 * that are revealed between one change and the next.
 */
export function useStickToBottom<Scroller extends HTMLElement>() {
  const scroller = useRef<Scroller>(null);
  const atEnd = useRef(true);
  const sizeWatcher = useRef<ResizeObserver | null>(null);

  const follow = useCallback(() => {
    if (atEnd.current && scroller.current) {
      scroller.current.scrollTop = scroller.current.scrollHeight;
    }
  }, []);

  /** A ref for the element whose growth is followed: the chat's content, inside the scroller. */
  const content = useCallback(
    (element: HTMLElement | null) => {
      sizeWatcher.current?.disconnect();
      sizeWatcher.current = element ? new ResizeObserver(follow) : null;

      if (element) {
        sizeWatcher.current?.observe(element);
      }
    },
    [follow],
  );

  useEffect(() => () => sizeWatcher.current?.disconnect(), []);

  const onScroll = useCallback(() => {
    const element = scroller.current;

    atEnd.current =
      !element ||
      element.scrollHeight - element.scrollTop - element.clientHeight < STICK_TO_BOTTOM_PX;
  }, []);

  const toEnd = useCallback(() => {
    atEnd.current = true;
    follow();
  }, [follow]);

  const letGo = useCallback(() => {
    atEnd.current = false;
  }, []);

  /** Shows the top and stops following: for a page with nothing yet to follow. */
  const toStart = useCallback(() => {
    atEnd.current = false;

    if (scroller.current) {
      scroller.current.scrollTop = 0;
    }
  }, []);

  return { scroller, content, onScroll, toEnd, toStart, letGo };
}
