import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { CHAT_SESSION_SOURCE, SESSION_LIST_LIMIT, type HermesSession } from '../chat.model.js';
import { hermesSessionEnvelopeSchema, hermesSessionListSchema } from '../chat.schema.js';
import { isoTime } from '../chat.utility.js';

export type StoredSession = ReturnType<SessionReadQuery['normaliseResponse']>[number];

@Injectable()
export class SessionReadQuery {
  private readonly logger = new Logger(SessionReadQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /** The chat sessions, most recently active first. */
  async getRecent() {
    const body = await this.hermes.json('/api/sessions', {
      query: { source: CHAT_SESSION_SOURCE, limit: SESSION_LIST_LIMIT },
    });
    const [list, errors] = parseSchema(hermesSessionListSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected session list from Hermes: ${errors.join('; ')}`);
    }

    return this.normaliseResponse(list?.data ?? []);
  }

  /** @throws HttpException 404 when the session does not exist. */
  async getById(sessionId: string) {
    const body = await this.hermes.json(`/api/sessions/${encodeURIComponent(sessionId)}`);
    const [envelope, errors] = parseSchema(hermesSessionEnvelopeSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected session from Hermes: ${errors.join('; ')}`);
    }

    return this.normaliseResponse(envelope ? [envelope.session] : [])[0] ?? null;
  }

  private normaliseResponse(sessions: HermesSession[]) {
    return sessions.map((session) => ({
      id: session.id,
      title: session.title?.trim() || null,
      preview: session.preview?.trim() || null,
      lastActiveAt: isoTime(session.last_active ?? session.started_at),
      pinned: session.pinned ?? false,
      tokens: (session.input_tokens ?? 0) + (session.output_tokens ?? 0),
    }));
  }
}
