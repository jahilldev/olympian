import { Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';

@Injectable()
export class RunSteerMutation {
  constructor(private readonly hermes: HermesService) {}

  /** @throws HttpException 409 when the run is no longer running. */
  async steer(runId: string, message: string) {
    const body = await this.hermes.json(`/v1/runs/${encodeURIComponent(runId)}/steer`, {
      method: 'POST',
      body: { input: message },
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    return (body as { status?: string } | null)?.status ?? null;
  }
}
