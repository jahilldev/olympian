import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { HermesPluginGuard } from '../../hermes/hermes.guard.js';
import { ToolUseDto } from '../connections.dto.js';
import type { ReadQuestionVerdict, ToolUseVerdict } from '../connections.model.js';
import { ConnectionsService } from '../connections.service.js';

/** What the Olympian plugin asks from inside Hermes, before a tool is used or while a service questions it. */
@Controller('api/connections/hooks')
@UseGuards(HermesPluginGuard)
@ApiExcludeController()
export class ConnectionsHookController {
  constructor(private readonly connections: ConnectionsService) {}

  @Post('tool-use')
  @HttpCode(200)
  toolUse(@Body() body: ToolUseDto): Promise<ToolUseVerdict> {
    return this.connections.toolUse(body);
  }

  @Post('read-question')
  @HttpCode(200)
  readQuestion(@Body() body: ToolUseDto): Promise<ReadQuestionVerdict> {
    return this.connections.readQuestion(body);
  }
}
