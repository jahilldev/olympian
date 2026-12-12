import { Injectable } from '@nestjs/common';
import { parseSchema } from '../../common/schema.utility.js';
import { HermesService } from '../../hermes/hermes.service.js';
import { gatewayReadinessSchema } from '../helpers.schema.js';

@Injectable()
export class ActiveDelegationsQuery {
  constructor(private readonly hermes: HermesService) {}

  /** How many delegations the gateway is running now; null when it does not say. */
  async count(): Promise<number | null> {
    try {
      const response = await this.hermes.request('/health/detailed', {
        signal: AbortSignal.timeout(3_000),
      });

      return response.ok ? this.normaliseResponse(await response.json()) : null;
    } catch {
      return null;
    }
  }

  private normaliseResponse(data: unknown) {
    const [readiness] = parseSchema(gatewayReadinessSchema, data);

    return readiness?.readiness.checks.background_queues.active_delegations ?? null;
  }
}
