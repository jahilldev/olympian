import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { HermesPluginGuard } from '../../hermes/hermes.guard.js';
import { HelperStartedDto, HelperStoppedDto } from '../helpers.dto.js';
import { HelpersService } from '../helpers.service.js';

/** What the Olympian plugin says from inside Hermes as a chat's helper starts and stops. */
@Controller('api/helpers/hooks')
@UseGuards(HermesPluginGuard)
@ApiExcludeController()
export class HelpersHookController {
  constructor(private readonly helpers: HelpersService) {}

  @Post('started')
  @HttpCode(204)
  started(@Body() body: HelperStartedDto): void {
    this.helpers.start(body);
  }

  @Post('stopped')
  @HttpCode(204)
  stopped(@Body() body: HelperStoppedDto): void {
    this.helpers.stop(body);
  }
}
