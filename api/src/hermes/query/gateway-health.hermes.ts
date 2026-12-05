import { Injectable } from '@nestjs/common';
import { HermesService } from '../hermes.service.js';

@Injectable()
export class GatewayHealthQuery {
  constructor(private readonly hermes: HermesService) {}

  /** Whether the gateway answers and accepts this server's key. */
  async isReachable() {
    try {
      const response = await this.hermes.request('/health/detailed', {
        signal: AbortSignal.timeout(3_000),
      });

      return this.normaliseResponse(response);
    } catch {
      return false;
    }
  }

  private normaliseResponse(response: Response) {
    return response.ok;
  }
}
