import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { MESSAGE_LIST_LIMIT } from '../chat.model.js';
import { hermesMessageListSchema } from '../chat.schema.js';
import { conversationMessages } from '../chat.utility.js';

@Injectable()
export class SessionMessagesQuery {
  private readonly logger = new Logger(SessionMessagesQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /** The session's latest messages, oldest first, as a person reads them. */
  async getLatest(sessionId: string) {
    const body = await this.hermes.json(`/api/sessions/${encodeURIComponent(sessionId)}/messages`, {
      query: { limit: MESSAGE_LIST_LIMIT, order: 'latest' },
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [list, errors] = parseSchema(hermesMessageListSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected transcript from Hermes: ${errors.join('; ')}`);
    }

    const oldestFirst = [...(list?.data ?? [])].sort(
      (earlier, later) => (earlier.timestamp ?? 0) - (later.timestamp ?? 0),
    );

    return conversationMessages(oldestFirst);
  }
}
