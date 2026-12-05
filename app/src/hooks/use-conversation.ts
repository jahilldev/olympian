import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { EMPTY_DRAFT, RUN_RETRY_DELAY_MS, type Draft, type Message, type Outgoing } from '../model';
import {
  createSession,
  errorMessage,
  followRun,
  getSession,
  sendMessage,
  steerRun,
  stopRun,
} from '../service';
import { applyRunEvent } from '../utility/run';

interface ConversationOptions {
  sessionId: string | null;
  /** The model that answers: the one this device chose, else the default; null until it is known. */
  model: string | null;
  /** Called with the id of the session a first message created. */
  onCreated: (sessionId: string) => void;
  /** Called when a reply finishes, so lists that show the session can refresh. */
  onReplied: () => void;
}

/**
 * One conversation: its messages, the reply being written, and sending, steering and stopping. The server
 * holds the run, so this only watches it: a dropped connection is followed again from the start,
 * and returning to the app reloads whatever happened meanwhile.
 */
export function useConversation(options: ConversationOptions) {
  const { sessionId, model, onCreated, onReplied } = options;
  const [title, setTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [steers, setSteers] = useState<string[]>([]);
  // A message just sent shows the images it carried from here until the server can serve them.
  const [sentImages, setSentImages] = useState<Record<string, string[]>>({});
  const following = useRef<AbortController | null>(null);
  const sessionIdRef = useRef(sessionId);

  const load = useCallback(async (id: string): Promise<boolean> => {
    const { data, error: loadError } = await getSession(id);

    if (sessionIdRef.current !== id) {
      return false;
    }

    if (loadError || !data) {
      setError(errorMessage(loadError));

      return false;
    }

    setTitle(data.title);
    setMessages(data.messages);

    return data.running;
  }, []);

  const follow = useCallback(
    async (id: string) => {
      following.current?.abort();

      const controller = new AbortController();

      following.current = controller;
      setDraft((current) => current ?? EMPTY_DRAFT);

      let finished = false;

      try {
        for await (const event of followRun(id, controller.signal)) {
          if (event.type === 'done') {
            finished = true;
          } else {
            setDraft((current) => applyRunEvent(current ?? EMPTY_DRAFT, event));
          }
        }
      } catch {
        // A dropped connection ends the stream without `done`; the check below follows it again.
      }

      if (controller.signal.aborted || sessionIdRef.current !== id) {
        return;
      }

      const stillRunning = await load(id);

      if (stillRunning && !finished) {
        setTimeout(() => void follow(id), RUN_RETRY_DELAY_MS);

        return;
      }

      setDraft((current) =>
        current?.failure ? { ...EMPTY_DRAFT, failure: current.failure } : null,
      );
      setSteers([]);
      onReplied();
    },
    [load, onReplied],
  );

  useEffect(() => {
    sessionIdRef.current = sessionId;
    following.current?.abort();
    setError(null);
    setDraft(null);
    setSteers([]);

    if (!sessionId) {
      setTitle(null);
      setMessages([]);

      return;
    }

    setLoading(true);
    void load(sessionId).then((running) => {
      setLoading(false);

      if (running) {
        void follow(sessionId);
      }
    });

    return () => following.current?.abort();
  }, [sessionId, load, follow]);

  useEffect(() => {
    const onVisible = () => {
      const id = sessionIdRef.current;

      if (document.visibilityState === 'visible' && id) {
        void load(id).then((running) => {
          if (running) {
            void follow(id);
          }
        });
      }
    };

    document.addEventListener('visibilitychange', onVisible);

    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load, follow]);

  const send = useCallback(
    async (outgoing: Outgoing) => {
      const pendingId = `pending-${Date.now()}`;

      setError(null);

      let id = sessionIdRef.current;

      if (!id) {
        const { data, error: createError } = await createSession();

        if (createError || !data) {
          setError(errorMessage(createError));

          return;
        }

        id = data.id;
        sessionIdRef.current = id;
      }

      setMessages((current) => [
        ...current,
        {
          id: pendingId,
          role: 'user',
          content: outgoing.text,
          sentAt: new Date().toISOString(),
          tools: [],
          thinking: null,
          images: outgoing.images.length,
          files: outgoing.files,
        },
      ]);
      setSentImages((current) => ({ ...current, [pendingId]: outgoing.images }));
      setDraft(EMPTY_DRAFT);

      const { error: sendError } = await sendMessage(id, outgoing, model);

      if (sendError) {
        setDraft(null);
        setError(errorMessage(sendError));

        return;
      }

      if (id !== sessionId) {
        onCreated(id);
      }

      void follow(id);
    },
    [sessionId, model, onCreated, follow],
  );

  /** Hands the reply being written a note to take into account, without stopping it. */
  const steer = useCallback(async (text: string) => {
    const id = sessionIdRef.current;

    if (!id) {
      return;
    }

    setError(null);

    const { error: steerError } = await steerRun(id, text);

    if (steerError) {
      setError(errorMessage(steerError));

      return;
    }

    setSteers((current) => [...current, text]);
  }, []);

  const stop = useCallback(async () => {
    if (sessionIdRef.current) {
      await stopRun(sessionIdRef.current);
    }
  }, []);

  return {
    title,
    messages,
    draft,
    loading,
    error,
    running: draft !== null && !draft.failure,
    steers,
    sentImages,
    send,
    steer,
    stop,
  };
}
