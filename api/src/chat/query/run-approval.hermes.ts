import { Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';
import type { ApprovalChoice } from '../chat.model.js';
import type { PendingApproval } from './run-pending-approval.hermes.js';

@Injectable()
export class RunApprovalMutation {
  constructor(private readonly hermes: HermesService) {}

  /**
   * Answers the approval a run is waiting on. Hermes refuses an answer that does not name the
   * request and the execution it belongs to, and refuses any key besides those, so they are
   * sent only when it named them.
   *
   * @throws HttpException 409 when the run is not waiting for an answer.
   */
  async answer(runId: string, choice: ApprovalChoice, pending: PendingApproval | null) {
    const body = await this.hermes.json(`/v1/runs/${encodeURIComponent(runId)}/approval`, {
      method: 'POST',
      body: pending
        ? { choice, request_id: pending.requestId, execution_generation: pending.generation }
        : { choice },
    });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    return (body as { resolved?: number } | null)?.resolved ?? 0;
  }
}
