import { useEffect, useRef } from 'preact/hooks';
import { useConversation } from '../../hooks/use-conversation';
import { useCopied } from '../../hooks/use-copied';
import { useReadAloud } from '../../hooks/use-read-aloud';
import type { Message, SharedOpening } from '../../model';
import { messageImageUrl } from '../../service';
import { Composer } from '../Composer';
import { DraftBubble } from '../DraftBubble';
import { MessageBubble } from '../MessageBubble';
import { Welcome } from '../Welcome';

interface ConversationProps {
  sessionId: string | null;
  model: string | null;
  opening: SharedOpening | null;
  onOpeningTaken: () => void;
  onCreated: (sessionId: string) => void;
  onReplied: () => void;
}

export function Conversation(props: ConversationProps) {
  const { sessionId, model, opening, onOpeningTaken, onCreated, onReplied } = props;
  const conversation = useConversation({ sessionId, model, onCreated, onReplied });
  const { messages, draft, steers, sentImages, loading, error, running, send, steer, stop } =
    conversation;
  const { copiedId, copy } = useCopied();
  const readAloud = useReadAloud();
  const end = useRef<HTMLDivElement>(null);
  const empty = messages.length === 0 && !draft && !loading;

  const imageUrls = (message: Message): string[] =>
    sentImages[message.id] ??
    Array.from({ length: sessionId ? message.images : 0 }, (_, index) =>
      messageImageUrl(sessionId ?? '', message.id, index),
    );

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages, draft, steers]);

  return (
    <div class="flex min-h-0 flex-1 flex-col">
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        {empty ? (
          <Welcome onPick={(prompt) => void send({ text: prompt, images: [], files: [] })} />
        ) : (
          <div class="mx-auto flex max-w-2xl flex-col gap-6 py-6">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                imageUrls={imageUrls(message)}
                copied={copiedId === message.id}
                speaking={readAloud.speakingId === message.id}
                onCopy={() => void copy(message.id, message.content)}
                onReadAloud={
                  readAloud.supported
                    ? () => readAloud.toggle(message.id, message.content)
                    : undefined
                }
              />
            ))}
            {draft && <DraftBubble draft={draft} />}
            {steers.map((note, index) => (
              <div key={index} class="flex flex-col items-end gap-1">
                <div class="max-w-[85%] rounded-2xl rounded-br-md border border-dashed border-line px-4 py-2 text-sm leading-relaxed whitespace-pre-wrap">
                  {note}
                </div>
                <p class="text-xs text-muted">Added while working</p>
              </div>
            ))}
            <div ref={end} />
          </div>
        )}
      </div>
      <div class="pb-safe px-3">
        <div class="mx-auto max-w-2xl pb-3">
          {error && <p class="px-2 pb-2 text-sm text-danger">{error}</p>}
          <Composer
            running={running}
            opening={opening}
            onOpeningTaken={onOpeningTaken}
            onSend={send}
            onSteer={steer}
            onStop={stop}
          />
        </div>
      </div>
    </div>
  );
}
