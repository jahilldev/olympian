import { Injectable, Logger } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { hermesJobListSchema } from '../schedule.schema.js';
import { toJob } from '../schedule.utility.js';

@Injectable()
export class JobListQuery {
  private readonly logger = new Logger(JobListQuery.name);

  constructor(private readonly hermes: HermesService) {}

  /** Every scheduled job, paused ones included. */
  async getAll() {
    const body = await this.hermes.json('/api/jobs', { query: { include_disabled: true } });

    return this.normaliseResponse(body);
  }

  private normaliseResponse(body: unknown) {
    const [list, errors] = parseSchema(hermesJobListSchema, body);

    if (errors) {
      this.logger.warn(`Unexpected job list from Hermes: ${errors.join('; ')}`);
    }

    return (list?.jobs ?? []).map(toJob);
  }
}
