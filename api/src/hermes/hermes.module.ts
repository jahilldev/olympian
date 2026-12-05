import { Global, Module } from '@nestjs/common';
import { HermesConfig } from './hermes.config.js';
import { HermesService } from './hermes.service.js';
import { GatewayHealthQuery } from './query/gateway-health.hermes.js';

@Global()
@Module({
  providers: [HermesConfig, HermesService, GatewayHealthQuery],
  exports: [HermesConfig, HermesService, GatewayHealthQuery],
})
export class HermesModule {}
