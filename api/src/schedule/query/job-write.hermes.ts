import { BadGatewayException, Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { JOB_DELIVERY, type JobCreateInput, type JobUpdateInput } from '../schedule.model.js';
import { hermesJobEnvelopeSchema } from '../schedule.schema.js';
import { toJob } from '../schedule.utility.js';

/** Every job write answers with the job as it now stands, so they share one normaliser. */
@Injectable()
export class JobWriteMutation {
  constructor(private readonly hermes: HermesService) {}

  /** @throws HttpException 400 when Hermes cannot read the schedule. */
  async create(input: JobCreateInput) {
    const body = await this.hermes.json('/api/jobs', {
      method: 'POST',
      body: { ...input, deliver: JOB_DELIVERY },
    });

    return this.normaliseResponse(body);
  }

  async update(jobId: string, input: JobUpdateInput) {
    const body = await this.hermes.json(`/api/jobs/${jobId}`, { method: 'PATCH', body: input });

    return this.normaliseResponse(body);
  }

  async pause(jobId: string) {
    return this.normaliseResponse(
      await this.hermes.json(`/api/jobs/${jobId}/pause`, { method: 'POST' }),
    );
  }

  async resume(jobId: string) {
    return this.normaliseResponse(
      await this.hermes.json(`/api/jobs/${jobId}/resume`, { method: 'POST' }),
    );
  }

  /** Queues the job to run now, outside its schedule. */
  async trigger(jobId: string) {
    return this.normaliseResponse(
      await this.hermes.json(`/api/jobs/${jobId}/run`, { method: 'POST' }),
    );
  }

  private normaliseResponse(body: unknown) {
    const [envelope, errors] = parseSchema(hermesJobEnvelopeSchema, body);

    if (!envelope) {
      throw new BadGatewayException(`Unexpected job from Hermes: ${errors.join('; ')}`);
    }

    return toJob(envelope.job);
  }
}
