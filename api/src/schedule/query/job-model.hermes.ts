import { BadGatewayException, Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { hermesJobModelSchema } from '../schedule.schema.js';

@Injectable()
export class JobModelMutation {
  constructor(private readonly hermes: HermesService) {}

  /**
   * Says which model runs a job, with the provider it is reached through; null has the job follow
   * the default model again. Hermes' API for jobs takes no model, so its own command sets it.
   *
   * @throws BadGatewayException when Hermes does not set it.
   */
  async setModel(jobId: string, route: { provider: string; model: string } | null) {
    const body = await this.hermes.command([
      'job-model',
      jobId,
      ...(route ? ['--provider', route.provider, '--model', route.model] : []),
    ]);

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [outcome] = parseSchema(hermesJobModelSchema, body);

    if (!outcome || outcome.error) {
      throw new BadGatewayException(outcome?.error ?? 'Hermes did not set the model of the job');
    }

    return outcome.model ?? null;
  }
}
