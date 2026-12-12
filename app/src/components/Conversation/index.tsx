import { useCallback, useEffect, useMemo, useRef } from 'preact/hooks';
import { useChatApproval } from '../../hooks/use-chat-approval';
import { useConversation } from '../../hooks/use-conversation';
import { useInstructionsProposal } from '../../hooks/use-instructions-proposal';
import { useCopied } from '../../hooks/use-copied';
import { PictureFolderContext } from '../../hooks/use-picture-folder';
import { useReadAloud } from '../../hooks/use-read-aloud';
import { useChatMode } from '../../hooks/use-chat-mode';
import { useStickToBottom } from '../../hooks/use-stick-to-bottom';
import { MAKING_ROOM_LABEL } from '../../model';
import type {
  Helper,
  Location,
  Message,
  ModelChoice,
  ProposingProject,
  ReplyMode,
  SharedOpening,
  Voice,
  WatchedRun,
} from '../../model';
import {
  conversationTurns,
  isStored,
  storedReplyDraft,
  turnsBeforeRun,
} from '../../utility/conversation';
import { compactSession, messageImageUrl } from '../../service';
import { contextUse } from '../../utility/context';
import { Composer } from '../Composer';
import { DraftBubble } from '../DraftBubble';
import { MessageBubble } from '../MessageBubble';
import { ReplyBubble } from '../ReplyBubble';
import { Welcome } from '../Welcome';
import { HelpersFinishedNote } from './HelpersFinishedNote';
import { HelpersNote } from './HelpersNote';
import { ProposalCard } from './ProposalCard';
import { WatchedRunNote } from './WatchedRunNote';

interface ConversationProps {
  sessionId: string | null;
  /** The project a chat started here joins, with its name for the welcome. */
  openingProject: { id: string; name: string } | null;
  /** The mode the chat opens in: the one its last message was sent with, else its project's. */
  startingMode: ReplyMode | null;
  /** The level the chat's project defaults to; null is Standard. */
  defaultMode: ReplyMode | null;
  modelChoice: ModelChoice;
  /** What a reply that has not started is waiting on. */
  waitingLabel: string;
  /** How many other chats are being answered now. */
  otherChatsRunning: number;
  /** How many tokens the model's context holds; null until the model server has said. */
  contextLimit: number | null;
  /** Whether this chat's earlier turns are being replaced with a summary now. */
  compacting: boolean;
  /** About how full the chat is since it was made shorter, until a reply measures it. */
  estimatedContextTokens: number | null;
  /** Whether this chat approves what the assistant asks to do by itself. */
  approvesUnasked: boolean;
  onApprovesUnasked: (sessionId: string, approvesUnasked: boolean) => void;
  /** The helpers the chat handed work to, still at it after its reply ended. */
  helpers: Helper[];
  /** The chat's project folder, where the pictures it shows are kept; '' for a chat in none. */
  pictureFolder: string;
  /** The chat's project while instructions proposed for it wait for approval; null otherwise. */
  proposingProject: ProposingProject | null;
  /** The scheduled job whose run this session is; null for a chat. A run is read, not written to. */
  watchedRun: WatchedRun | null;
  voice: Voice;
  locate: () => Promise<Location | null>;
  opening: SharedOpening | null;
  onOpeningTaken: () => void;
  onCreated: (sessionId: string) => void;
  onReplied: () => void;
}

export function Conversation(props: ConversationProps) {
  const { sessionId, modelChoice, waitingLabel, voice, locate, opening, onOpeningTaken } = props;
  const model = modelChoice.activeModel;
  const { onCreated } = props;
  const approval = useChatApproval({
    sessionId,
    stored: props.approvesUnasked,
    onChange: props.onApprovesUnasked,
  });
  const chatMode = useChatMode({ sessionId, starting: props.startingMode });
  const { noteCreated } = approval;
  const { noteCreated: noteModeCreated } = chatMode;
  const conversation = useConversation({
    sessionId,
    projectId: props.openingProject?.id ?? null,
    model,
    approvesUnasked: approval.approvesUnasked,
    watching: props.watchedRun?.running ?? false,
    locate,
    onCreated: useCallback(
      (createdId: string) => {
        noteCreated(createdId);
        noteModeCreated(createdId);
        onCreated(createdId);
      },
      [noteCreated, noteModeCreated, onCreated],
    ),
    onReplied: props.onReplied,
  });
  const { messages, draft, steers, sentImages, loading, error, running, send, steer, stop } =
    conversation;
  const instructionsProposal = useInstructionsProposal({
    projectId: props.proposingProject?.id ?? null,
    opening: props.proposingProject?.opening ?? null,
  });
  const { copiedId, copy } = useCopied();
  const readAloud = useReadAloud(voice.speech);
  const stick = useStickToBottom<HTMLDivElement>();
  const openedSessionId = useRef<string | null | undefined>(undefined);
  const shownSent = useRef({ pendingId: '', steerCount: 0 });
  const empty = messages.length === 0 && !draft && !loading;
  // A scheduled run is not streamed here but read again as it stores each message; while it goes
  // on, its reply is drawn as a live one would be, in order and open, and not as a finished reply
  // whose latest message stands alone under a closed list of everything before it.
  const watchingRun = !running && (props.watchedRun?.running ?? false);
  const { turns, watchedDraft } = useMemo(() => {
    const storedTurns = conversationTurns(messages);

    if (watchingRun) {
      return { turns: turnsBeforeRun(storedTurns), watchedDraft: storedReplyDraft(storedTurns) };
    }

    return { turns: running ? turnsBeforeRun(storedTurns) : storedTurns, watchedDraft: null };
  }, [messages, running, watchingRun]);
  const shownDraft = draft ?? watchedDraft;

  const imageUrls = (message: Message): string[] =>
    sentImages[message.id] ??
    Array.from({ length: sessionId ? message.images : 0 }, (_, index) =>
      messageImageUrl(sessionId ?? '', message.id, index),
    );

  useEffect(() => {
    const lastMessage = messages.at(-1);
    const pendingId = lastMessage && !isStored(lastMessage) ? lastMessage.id : '';
    const justSent =
      (pendingId !== '' && pendingId !== shownSent.current.pendingId) ||
      steers.length > shownSent.current.steerCount;

    shownSent.current = { pendingId, steerCount: steers.length };
    // A search result opens the chat at the message it found; anything else opens at the end.
    const found = location.hash.startsWith('#message-')
      ? document.getElementById(location.hash.slice(1))
      : null;

    if (empty) {
      // A chat with nothing in it shows its welcome from the top, on a screen too short for it
      // too. It is not yet opened: a stored chat is empty for a moment before its messages
      // arrive, and must still open at its end when they do.
      stick.toStart();

      return;
    }

    if (found) {
      stick.letGo();
      found.scrollIntoView({ block: 'center' });
      // Taken once: later messages in this chat scroll to the end as usual.
      history.replaceState(null, '', location.pathname);
    } else if (openedSessionId.current !== sessionId || justSent) {
      // A chat opens at its end, and a message just sent is shown. From there the end is
      // followed as the reply grows, unless the reader has scrolled up to read. The messages
      // are read again while a reply runs, with the question still last, so it is a message not
      // yet stored, not the last message being the reader's, that means one was just sent.
      stick.toEnd();
    }

    openedSessionId.current = sessionId;
  }, [sessionId, messages, steers.length, stick, empty]);

  return (
    <PictureFolderContext.Provider value={props.pictureFolder}>
      <div class="flex min-h-0 flex-1 flex-col">
        <div
          ref={stick.scroller}
          class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4"
          onScroll={stick.onScroll}
        >
          {empty ? (
            <Welcome
              projectName={props.openingProject?.name ?? null}
              onPick={(prompt) => void send({ text: prompt, images: [], files: [], mode: null })}
            />
          ) : (
            <div ref={stick.content} class="mx-auto flex max-w-3xl flex-col gap-7 py-6">
              {turns.map((turn) => {
                if (turn.kind === 'user' && turn.message.notice === 'helpersContinue') {
                  return null;
                }

                if (turn.kind === 'user' && turn.message.notice === 'helpersFinished') {
                  return <HelpersFinishedNote key={turn.message.id} message={turn.message} />;
                }

                return turn.kind === 'user' ? (
                  <MessageBubble
                    key={turn.message.id}
                    message={turn.message}
                    imageUrls={imageUrls(turn.message)}
                    onEdit={
                      !running && !props.watchedRun && isStored(turn.message)
                        ? () => void conversation.startEdit(turn.message)
                        : undefined
                    }
                  />
                ) : (
                  <ReplyBubble
                    key={turn.answer.id}
                    reply={turn}
                    copied={copiedId === turn.answer.id}
                    speaking={readAloud.speakingId === turn.answer.id}
                    onCopy={() => void copy(turn.answer.id, turn.answer.content)}
                    onReadAloud={
                      readAloud.supported
                        ? () => readAloud.toggle(turn.answer.id, turn.answer.content)
                        : undefined
                    }
                    onRetry={
                      !running && !props.watchedRun && isStored(turn.answer)
                        ? () => void conversation.retry(turn.answer)
                        : undefined
                    }
                  />
                );
              })}
              {shownDraft && (
                <DraftBubble
                  draft={shownDraft}
                  waitingLabel={props.compacting ? MAKING_ROOM_LABEL : waitingLabel}
                  otherChatsRunning={props.otherChatsRunning}
                  onAnswer={(choice) => void conversation.answer(choice)}
                />
              )}
              {!running && props.helpers.length > 0 && <HelpersNote helpers={props.helpers} />}
              {!running && props.proposingProject && instructionsProposal.proposal !== null && (
                <ProposalCard
                  projectName={props.proposingProject.name}
                  proposal={instructionsProposal.proposal}
                  saving={instructionsProposal.saving}
                  error={instructionsProposal.error}
                  onApprove={instructionsProposal.approve}
                  onDecline={instructionsProposal.decline}
                />
              )}
              {steers.map((note, index) => (
                <div key={index} class="flex flex-col items-end gap-1">
                  <div class="max-w-[85%] rounded-2xl rounded-br-md border border-dashed border-line px-4 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                    {note}
                  </div>
                  <p class="text-xs text-muted">Added while working</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div class="pb-safe px-3">
          <div class="mx-auto max-w-3xl pb-3">
            {error && <p class="px-2 pb-2 text-sm text-danger">{error}</p>}
            {props.watchedRun ? (
              <WatchedRunNote run={props.watchedRun} />
            ) : (
              <Composer
                running={running}
                context={contextUse(conversation.messages, {
                  limitTokens: props.contextLimit,
                  compacting: props.compacting,
                  estimatedTokens: props.estimatedContextTokens,
                  running,
                })}
                onCompact={(thorough) => sessionId && void compactSession(sessionId, thorough)}
                approvesUnasked={approval.approvesUnasked}
                onToggleApprovesUnasked={approval.toggle}
                opening={opening}
                onOpeningTaken={onOpeningTaken}
                editing={conversation.editing}
                onCancelEdit={conversation.cancelEdit}
                modelChoice={modelChoice}
                mode={chatMode.mode}
                defaultMode={props.defaultMode}
                onPickMode={chatMode.pick}
                transcribeOnServer={voice.transcription}
                onSend={send}
                onSteer={steer}
                onStop={stop}
              />
            )}
          </div>
        </div>
      </div>
    </PictureFolderContext.Provider>
  );
}
