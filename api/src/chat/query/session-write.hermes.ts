import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import type { SessionUpdateInput } from '../chat.model.js';
import { hermesSessionEnvelopeSchema } from '../chat.schema.js';

@Injectable()
export class SessionWriteMutation {
  constructor(private readonly hermes: HermesService) {}

  /** Creates an empty session and returns its id. */
  async create(title?: string) {
    const body = await this.hermes.json('/api/sessions', {
      method: 'POST',
      body: title ? { title } : {},
    });

    return this.normaliseResponse(body);
  }

  /** Changes the session's title or whether it is pinned. */
  async update(sessionId: string, changes: Pick<SessionUpdateInput, 'title' | 'pinned'>) {
    const body = await this.hermes.json(`/api/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      body: changes,
    });

    return this.normaliseResponse(body);
  }

  /** Copies the session, messages included, into a new one and returns the copy's id. */
  async fork(sessionId: string) {
    const body = await this.hermes.json(`/api/sessions/${encodeURIComponent(sessionId)}/fork`, {
      method: 'POST',
      body: {},
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [envelope] = parseSchema(hermesSessionEnvelopeSchema, body);

    return envelope?.session.id ?? null;
  }
}
