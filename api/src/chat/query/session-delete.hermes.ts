import { Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';

@Injectable()
export class SessionDeleteMutation {
  constructor(private readonly hermes: HermesService) {}

  async deleteById(sessionId: string) {
    const body = await this.hermes.json(`/api/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    return Boolean((body as { deleted?: unknown } | null)?.deleted);
  }
}
