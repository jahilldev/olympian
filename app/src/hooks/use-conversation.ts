import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import {
  EMPTY_DRAFT,
  REPLAY_CATCH_UP_MS,
  RUN_RETRY_DELAY_MS,
  type ApprovalChoice,
  DRAFT_REDRAW_INTERVAL_MS,
  type RunEvent,
  SERVER_ERROR_STATUS,
  type Draft,
  type Location,
  type Message,
  type MessageEdit,
  type Outgoing,
  WATCHED_RUN_POLL_INTERVAL_MS,
} from '../model';
import {
  answerApproval,
  createSession,
  errorMessage,
  followRun,
  getSession,
  messageImageUrl,
  rewindSession,
  sendMessage,
  steerRun,
  stopRun,
} from '../service';
import { retryTarget } from '../utility/conversation';
import { imageDataUrl } from '../utility/image';
import { applyRunEvent, caughtUp } from '../utility/run';
import { useChatChanges } from './use-chat-changes';

interface ConversationOptions {
  sessionId: string | null;
  /** The project a chat started here joins; null for an ordinary chat. */
  projectId: string | null;
  /** The model that answers: the one this device chose, else the default; null until it is known. */
  model: string | null;
  /** Whether a chat started here approves what the assistant asks to do by itself. */
  approvesUnasked: boolean;
  /** Whether the session is written by something else as it is read, and so is read again often. */
  watching: boolean;
  /** Where the phone is, when its owner shares that; asked for as each message is sent. */
  locate: () => Promise<Location | null>;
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
  const { sessionId, projectId, model, approvesUnasked, locate, onCreated, onReplied } = options;
  const { watching } = options;
  const [editing, setEditing] = useState<MessageEdit | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [steers, setSteers] = useState<string[]>([]);
  // A message just sent shows the images it carried from here until the server can serve them.
  const [sentImages, setSentImages] = useState<Record<string, string[]>>({});
  const following = useRef<AbortController | null>(null);
  // True from a message being sent until its run is followed, so the server's own announcement
  // of that run is not mistaken for one begun on another device.
  const sending = useRef(false);
  const sessionIdRef = useRef(sessionId);
  const shownDraft = useRef(draft);

  shownDraft.current = draft;

  const load = useCallback(async (id: string): Promise<boolean> => {
    // The server restarting, or the proxy in front of it, fails a read for a moment; that is
    // tried once more before it is shown as an error.
    const readSession = () =>
      getSession(id).catch(() => ({ data: undefined, error: undefined, response: undefined }));
    let { data, error: loadError, response } = await readSession();

    if (!data && (!response || response.status >= SERVER_ERROR_STATUS)) {
      await new Promise((resolve) => setTimeout(resolve, RUN_RETRY_DELAY_MS));
      ({ data, error: loadError, response } = await readSession());
    }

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
      let unshownEvents: RunEvent[] = [];
      let redraw: ReturnType<typeof setTimeout> | null = null;
      // The server replays the run from its start, which would empty a reply already shown and
      // draw it again batch by batch: the chat would shrink under a reader who had scrolled up,
      // and the browser would drop them to the end. The replay is built here until it catches up.
      let replay: Draft | null = EMPTY_DRAFT;
      const replayDeadline = Date.now() + REPLAY_CATCH_UP_MS;

      const showEvents = () => {
        const events = unshownEvents;

        unshownEvents = [];
        redraw = null;

        if (events.length === 0) {
          return;
        }

        if (replay) {
          replay = events.reduce(applyRunEvent, replay);

          if (caughtUp(replay, shownDraft.current) || Date.now() > replayDeadline) {
            setDraft(replay);
            replay = null;
          }

          return;
        }

        setDraft((current) => events.reduce(applyRunEvent, current ?? EMPTY_DRAFT));
      };

      try {
        for await (const event of followRun(id, controller.signal)) {
          if (event.type === 'done') {
            finished = true;
          } else {
            unshownEvents.push(event);
            redraw ??= setTimeout(showEvents, DRAFT_REDRAW_INTERVAL_MS);
          }
        }
      } catch {
        // A dropped connection ends the stream without `done`; the check below follows it again.
      }

      if (redraw) {
        clearTimeout(redraw);
      }

      if (!controller.signal.aborted) {
        showEvents();
      }

      if (controller.signal.aborted || sessionIdRef.current !== id) {
        return;
      }

      following.current = null;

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
    following.current = null;
    setError(null);
    setDraft(null);
    setSteers([]);
    setEditing(null);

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
    if (!watching || !sessionId) {
      return;
    }

    const timer = setInterval(() => void load(sessionId), WATCHED_RUN_POLL_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      // What the run wrote last is not there until it has ended, so it is read once more.
      void load(sessionId);
    };
  }, [watching, sessionId, load]);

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

  // A reply begun, ended or taken back on another device: this chat is read again, and a reply
  // being written there is followed here. What this device began it already follows.
  useChatChanges((change) => {
    const id = sessionIdRef.current;

    if (change.type !== 'session' || change.sessionId !== id) {
      return;
    }

    if (sending.current || following.current) {
      return;
    }

    void load(id).then((running) => {
      if (running && !following.current) {
        void follow(id);
      }
    });
  });

  /**
   * Sends a message. With `replacedMessageId` the chat first goes back to before that message,
   * so the one sent takes its place and everything after it is written again.
   */
  const deliver = useCallback(
    async (outgoing: Outgoing, replacedMessageId: string | null) => {
      const pendingId = `pending-${Date.now()}`;

      sending.current = true;
      setError(null);

      let id = sessionIdRef.current;

      if (id && replacedMessageId) {
        const { error: rewindError } = await rewindSession(id, replacedMessageId);

        if (rewindError) {
          setError(errorMessage(rewindError));

          sending.current = false;

          return;
        }

        setMessages((current) =>
          current.slice(
            0,
            current.findIndex((message) => message.id === replacedMessageId),
          ),
        );
      }

      if (!id) {
        const { data, error: createError } = await createSession(projectId, approvesUnasked);

        if (createError || !data) {
          setError(errorMessage(createError));

          sending.current = false;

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
          stats: null,
          notice: null,
        },
      ]);
      setSentImages((current) => ({ ...current, [pendingId]: outgoing.images }));
      setDraft(EMPTY_DRAFT);

      const { error: sendError } = await sendMessage(id, outgoing, {
        model,
        location: await locate(),
      });

      if (sendError) {
        setDraft(null);
        setError(errorMessage(sendError));

        sending.current = false;

        return;
      }

      if (id !== sessionId) {
        onCreated(id);
      }

      void follow(id);
      sending.current = false;
    },
    [sessionId, projectId, model, approvesUnasked, locate, onCreated, follow],
  );

  const send = useCallback(
    (outgoing: Outgoing) => {
      const replacedMessageId = editing?.messageId ?? null;

      setEditing(null);

      return deliver(outgoing, replacedMessageId);
    },
    [deliver, editing],
  );

  /** The images a stored message carried, loaded back as data to send again. */
  const storedImages = useCallback(async (message: Message): Promise<string[]> => {
    const id = sessionIdRef.current;
    const loaded = await Promise.all(
      Array.from({ length: id ? message.images : 0 }, (_, index) =>
        imageDataUrl(messageImageUrl(id ?? '', message.id, index)),
      ),
    );

    return loaded.filter((image) => image !== null);
  }, []);

  /** Writes a reply again: the chat goes back to the message that asked for it, which is sent as it was. */
  const retry = useCallback(
    async (message: Message) => {
      const asked = retryTarget(messages, message);

      if (asked) {
        await deliver(
          {
            text: asked.content,
            images: await storedImages(asked),
            files: asked.files,
            mode: null,
          },
          asked.id,
        );
      }
    },
    [messages, deliver, storedImages],
  );

  /** Takes a sent message back into the composer; sending it replaces the message and all after it. */
  const startEdit = useCallback(
    async (message: Message) => {
      setEditing({
        messageId: message.id,
        text: message.content,
        images: await storedImages(message),
        files: message.files,
      });
    },
    [storedImages],
  );

  const cancelEdit = useCallback(() => setEditing(null), []);

  /** Answers what the reply is waiting to be allowed to do. The card goes at once; the run says when it moves on. */
  const answer = useCallback(async (choice: ApprovalChoice) => {
    const id = sessionIdRef.current;

    if (!id) {
      return;
    }

    setDraft((current) => (current ? { ...current, approval: null } : current));

    const { error: answerError } = await answerApproval(id, choice);

    if (answerError) {
      setError(errorMessage(answerError));
    }
  }, []);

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
    editing,
    send,
    retry,
    startEdit,
    cancelEdit,
    answer,
    steer,
    stop,
  };
}
