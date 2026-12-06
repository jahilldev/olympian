import { Injectable } from '@nestjs/common';
import { HermesService } from '../../hermes/hermes.service.js';

@Injectable()
export class ConnectionSignOutMutation {
  constructor(private readonly hermes: HermesService) {}

  /** Has Hermes forget a service's grant, so a removed connection leaves no way back in to it. */
  async forget(name: string) {
    return this.normaliseResponse(await this.hermes.command(['sign-out', name]));
  }

  private normaliseResponse(body: unknown) {
    return (body as { removed?: boolean } | null)?.removed === true;
  }
}
