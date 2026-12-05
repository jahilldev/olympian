import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { hermesRewindSchema } from '../chat.schema.js';

@Injectable()
export class MessageRewindMutation {
  constructor(private readonly hermes: HermesService) {}

  /**
   * Takes the session back to before one of its user messages: that message and everything
   * after it are removed. Resolves with why Hermes refused, or null when it was done.
   */
  async rewindTo(sessionId: string, messageId: string) {
    const body = await this.hermes.command(['rewind', sessionId, messageId]);

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [outcome] = parseSchema(hermesRewindSchema, body);

    if (outcome?.removed !== undefined) {
      return null;
    }

    return outcome?.error ?? 'Hermes could not go back to that message';
  }
}
