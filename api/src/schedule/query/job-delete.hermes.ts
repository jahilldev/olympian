import { Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';

@Injectable()
export class JobDeleteMutation {
  constructor(private readonly hermes: HermesService) {}

  async deleteById(jobId: string) {
    return this.normaliseResponse(
      await this.hermes.json(`/api/jobs/${jobId}`, { method: 'DELETE' }),
    );
  }

  private normaliseResponse(body: unknown) {
    return Boolean((body as { ok?: unknown } | null)?.ok);
  }
}
