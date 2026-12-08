import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { COMPACT_TIMEOUT_MS } from '../chat.model.js';
import { hermesCompactSchema } from '../chat.schema.js';

@Injectable()
export class SessionCompactMutation {
  constructor(private readonly hermes: HermesService) {}

  /**
   * Replaces the session's earlier turns with a summary the model writes of them, keeping the
   * opening message and the last few. A thorough summary is one the model thinks about first:
   * about three times slower, and it keeps more of the detail. Resolves with why it was not done,
   * null when it was, and about how many tokens the summary took out of the chat.
   */
  async compact(sessionId: string, thorough: boolean) {
    const body = await this.hermes.command(
      ['compact', sessionId, ...(thorough ? ['--thorough'] : [])],
      COMPACT_TIMEOUT_MS,
    );

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [outcome] = parseSchema(hermesCompactSchema, body);

    if (outcome?.compacted) {
      return { refusal: null, tokensRemoved: outcome.tokensRemoved ?? null };
    }

    return {
      refusal: outcome?.error ?? 'There is too little in this chat to make it shorter',
      tokensRemoved: null,
    };
  }
}
