import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { CHAT_SESSION_SOURCE, type SearchHit } from '../chat.model.js';
import { hermesSearchSchema } from '../chat.schema.js';
import { isoTime, snippetParts } from '../chat.utility.js';

@Injectable()
export class MessageSearchQuery {
  private readonly logger = new Logger(MessageSearchQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /** The messages of chats whose text matches, newest first. */
  async matching(searchText: string) {
    const body = await this.hermes.command(['search', searchText, '--source', CHAT_SESSION_SOURCE]);

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [found, errors] = parseSchema(hermesSearchSchema, body);

    if (!found) {
      this.logger.warn(`Hermes' search answered an unexpected shape: ${errors.join('; ')}`);

      return [];
    }

    return found.hits.flatMap(({ role, ...hit }): Omit<SearchHit, 'title'>[] =>
      role === 'user' || role === 'assistant'
        ? [
            {
              sessionId: hit.session_id,
              messageId: String(hit.message_id),
              role,
              parts: snippetParts(hit.snippet ?? ''),
              sentAt: isoTime(hit.timestamp),
            },
          ]
        : [],
    );
  }
}
