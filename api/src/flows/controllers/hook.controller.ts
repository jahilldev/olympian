import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { FlowsService } from '../flows.service.js';

/**
 * The address another program calls to start a flow. It has no guard of its own: the caller is
 * a script or a service with no login to check, so the key in the address is what lets it in.
 */
@Controller('api/flows/hooks')
@ApiExcludeController()
export class FlowsHookController {
  constructor(private readonly flows: FlowsService) {}

  @Post(':key')
  @HttpCode(202)
  async start(@Param('key') key: string, @Body() body: unknown): Promise<{ runId: string }> {
    const run = await this.flows.startFromHook(key, body);

    return { runId: run.id };
  }
}
