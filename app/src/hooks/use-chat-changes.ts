import { useEffect, useRef } from 'preact/hooks';
import { CHAT_CHANGES_URL, type ChatChange } from '../model';

type ChangeListener = (change: ChatChange) => void;

const listeners = new Set<ChangeListener>();
let source: EventSource | null = null;

function tell(change: ChatChange): void {
  listeners.forEach((listener) => listener(change));
}

/** One connection for the whole app, opened by the first listener and closed by the last. */
function listen(listener: ChangeListener): () => void {
  listeners.add(listener);

  if (!source) {
    source = new EventSource(CHAT_CHANGES_URL);
    source.onmessage = (message) => tell(JSON.parse(message.data as string) as ChatChange);
    // The stream replays nothing, so whatever changed while it was down is read again once it
    // is back. The browser reconnects by itself.
    source.onopen = () => tell({ type: 'sessions' });
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      source?.close();
      source = null;
    }
  };
}

/**
 * Calls `onChange` for each change the server announces, whichever device made it, so this copy
 * of the app stays current without a reload.
 */
export function useChatChanges(onChange: ChangeListener): void {
  const latest = useRef(onChange);

  latest.current = onChange;

  useEffect(() => listen((change) => latest.current(change)), []);
}
