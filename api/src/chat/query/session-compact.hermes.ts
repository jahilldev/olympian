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
   * opening message and the last few. Resolves with why it was not done, or null when it was.
   */
  async compact(sessionId: string) {
    const body = await this.hermes.command(['compact', sessionId], COMPACT_TIMEOUT_MS);

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [outcome] = parseSchema(hermesCompactSchema, body);

    if (outcome?.compacted) {
      return null;
    }

    return outcome?.error ?? 'There is too little in this chat to make it shorter';
  }
}
