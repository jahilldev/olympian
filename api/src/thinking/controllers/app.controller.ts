import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { ThinkingSettingsDto } from '../thinking.dto.js';
import { ThinkingService } from '../thinking.service.js';

@Controller('api/thinking')
@UseGuards(AccessGuard)
export class ThinkingAppController {
  constructor(private readonly thinking: ThinkingService) {}

  @Get()
  @ApiOkResponse({ type: ThinkingSettingsDto })
  settings(): Promise<ThinkingSettingsDto> {
    return this.thinking.settings();
  }

  @Put()
  @ApiOkResponse({ type: ThinkingSettingsDto })
  save(@Body() body: ThinkingSettingsDto): Promise<ThinkingSettingsDto> {
    return this.thinking.save(body);
  }
}
