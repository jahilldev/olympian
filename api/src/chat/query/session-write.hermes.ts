import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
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

  async rename(sessionId: string, title: string) {
    const body = await this.hermes.json(`/api/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      body: { title },
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [envelope] = parseSchema(hermesSessionEnvelopeSchema, body);

    return envelope?.session.id ?? null;
  }
}
