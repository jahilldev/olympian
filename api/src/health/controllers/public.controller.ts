import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { GatewayHealthQuery } from '../../hermes/query/gateway-health.hermes.js';
import { HealthDto } from '../health.dto.js';

@Controller('api/health')
export class HealthPublicController {
  constructor(private readonly gatewayHealth: GatewayHealthQuery) {}

  @Get()
  @ApiOkResponse({ type: HealthDto })
  async check(): Promise<HealthDto> {
    return { hermes: await this.gatewayHealth.isReachable() };
  }
}
