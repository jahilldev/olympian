import { Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';

@Injectable()
export class RunStopMutation {
  constructor(private readonly hermes: HermesService) {}

  /**
   * Interrupts a run. Closing the connection that reads it is not enough: a turn waiting its
   * go at the model carries on until it is served, holding its session meanwhile.
   *
   * @throws HttpException 409 when the run is no longer active.
   */
  async stop(runId: string) {
    const body = await this.hermes.json(`/v1/runs/${encodeURIComponent(runId)}/stop`, {
      method: 'POST',
      body: {},
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    return (body as { status?: string } | null)?.status ?? null;
  }
}
