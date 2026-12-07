import { useCallback, useEffect, useRef } from 'preact/hooks';
import { followsEnd } from '../utility/scroll';

/**
 * Keeps a scrolling chat at its end while what it holds grows, for as long as the reader is at
 * the end. Scrolling up to read lets go at once, as does a finger on the chat until it lifts;
 * scrolling back down, or `toEnd`, takes hold again.
 * It follows the content's size, not each change to the reply, so it keeps pace with words
 * that are revealed between one change and the next.
 */
export function useStickToBottom<Scroller extends HTMLElement>() {
  const scroller = useRef<Scroller>(null);
  const atEnd = useRef(true);
  const lastTop = useRef(0);
  const touching = useRef(false);
  const sizeWatcher = useRef<ResizeObserver | null>(null);

  const follow = useCallback(() => {
    if (atEnd.current && !touching.current && scroller.current) {
      scroller.current.scrollTop = scroller.current.scrollHeight;
      lastTop.current = scroller.current.scrollTop;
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

  const onScroll = useCallback(() => {
    const element = scroller.current;

    if (!element) {
      return;
    }

    atEnd.current = followsEnd(
      {
        top: element.scrollTop,
        previousTop: lastTop.current,
        distanceToEnd: element.scrollHeight - element.scrollTop - element.clientHeight,
      },
      atEnd.current,
    );
    lastTop.current = element.scrollTop;
  }, []);

  useEffect(() => {
    const element = scroller.current;
    const letGoOnWheelUp = (event: WheelEvent) => {
      if (event.deltaY < 0) {
        atEnd.current = false;
      }
    };
    const hold = () => {
      touching.current = true;
    };
    const release = () => {
      touching.current = false;
      follow();
    };

    element?.addEventListener('wheel', letGoOnWheelUp, { passive: true });
    element?.addEventListener('touchstart', hold, { passive: true });
    element?.addEventListener('touchend', release, { passive: true });
    element?.addEventListener('touchcancel', release, { passive: true });

    return () => {
      sizeWatcher.current?.disconnect();
      element?.removeEventListener('wheel', letGoOnWheelUp);
      element?.removeEventListener('touchstart', hold);
      element?.removeEventListener('touchend', release);
      element?.removeEventListener('touchcancel', release);
    };
  }, [follow]);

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
      lastTop.current = 0;
    }
  }, []);

  return { scroller, content, onScroll, toEnd, toStart, letGo };
}
