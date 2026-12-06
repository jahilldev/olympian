import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { hermesRunSchema } from '../chat.schema.js';

export type PendingApproval = NonNullable<ReturnType<RunPendingApprovalQuery['normaliseResponse']>>;

@Injectable()
export class RunPendingApprovalQuery {
  private readonly logger = new Logger(RunPendingApprovalQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /**
   * The approval a run is waiting on, as Hermes must be told which one is answered. Null when
   * Hermes names none: an older gateway keeps one approval for a run and takes the answer alone.
   */
  async forRun(runId: string) {
    return this.normaliseResponse(await this.hermes.json(`/v1/runs/${encodeURIComponent(runId)}`));
  }

  private normaliseResponse(body: unknown) {
    const [run, errors] = parseSchema(hermesRunSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected run from Hermes: ${errors.join('; ')}`);
    }

    const approval = run?.pending_controls.find((control) => control.kind === 'approval');

    if (!run || !approval || run.execution_generation === undefined) {
      return null;
    }

    return { requestId: approval.prompt_id, generation: run.execution_generation };
  }
}
