import { Global, Module } from '@nestjs/common';
import { HermesConfig } from './hermes.config.js';
import { HermesPluginGuard } from './hermes.guard.js';
import { HermesService } from './hermes.service.js';
import { GatewayHealthQuery } from './query/gateway-health.hermes.js';

@Global()
@Module({
  providers: [HermesConfig, HermesService, GatewayHealthQuery, HermesPluginGuard],
  exports: [HermesConfig, HermesService, GatewayHealthQuery, HermesPluginGuard],
})
export class HermesModule {}
