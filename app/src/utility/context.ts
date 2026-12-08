import {
  CONTEXT_FILLING_SHARE,
  CONTEXT_FULL_SHARE,
  type ContextLevel,
  type ContextUse,
  type Message,
} from '../model';
import { compactCount } from './sessions';
import { percent } from './system';

/**
 * How much of the model's context the chat fills, from the figure its latest reply was measured
 * at. `share` is null while nothing has been measured: a new chat, or one just made shorter.
 */
export function contextUse(
  messages: Message[],
  chat: {
    limitTokens: number | null;
    compacting: boolean;
    running: boolean;
    /** The server's estimate for a chat made shorter whose next reply has not measured it. */
    estimatedTokens: number | null;
  },
): ContextUse | null {
  if (!chat.limitTokens) {
    return null;
  }

  const measuredTokens =
    messages.findLast((message) => message.stats?.contextTokens != null)?.stats?.contextTokens ??
    null;
  const usedTokens = measuredTokens ?? chat.estimatedTokens;

  return {
    usedTokens,
    limitTokens: chat.limitTokens,
    share: usedTokens === null ? null : Math.min(1, usedTokens / chat.limitTokens),
    estimated: measuredTokens === null && usedTokens !== null,
    compacting: chat.compacting,
    compactable: !chat.compacting && !chat.running && messages.length > 0,
  };
}

/** Which of three states the ring is drawn in: plenty of room, filling up, or nearly full. */
export function contextLevel(share: number): ContextLevel {
  if (share >= CONTEXT_FULL_SHARE) {
    return 'full';
  }

  return share >= CONTEXT_FILLING_SHARE ? 'filling' : 'roomy';
}

/** The ring in words: "Context 62% full · 81K of 131K tokens". */
export function contextSummary(context: ContextUse): string {
  if (context.compacting) {
    return 'Making this chat shorter';
  }

  if (context.usedTokens === null || context.share === null) {
    return 'Context not measured yet';
  }

  const fullness = context.estimated ? `about ${percent(context.share)}` : percent(context.share);

  return `Context ${fullness} full · ${compactCount(context.usedTokens)} of ${compactCount(context.limitTokens)} tokens`;
}
