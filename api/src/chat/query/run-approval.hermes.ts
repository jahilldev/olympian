import { Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';
import type { ApprovalChoice } from '../chat.model.js';

@Injectable()
export class RunApprovalMutation {
  constructor(private readonly hermes: HermesService) {}

  /** @throws HttpException 409 when the run is not waiting for an answer. */
  async answer(runId: string, choice: ApprovalChoice) {
    const body = await this.hermes.json(`/v1/runs/${encodeURIComponent(runId)}/approval`, {
      method: 'POST',
      body: { choice },
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    return (body as { resolved?: number } | null)?.resolved ?? 0;
  }
}
