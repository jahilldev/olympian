import { Body, Controller, Delete, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { PushKeyDto, PushSubscriptionDto, PushUnsubscribeDto } from '../notify.dto.js';
import { NotifyService } from '../notify.service.js';

@Controller('api/notify')
@UseGuards(AccessGuard)
export class NotifyAppController {
  constructor(private readonly notify: NotifyService) {}

  @Get('key')
  @ApiOkResponse({ type: PushKeyDto })
  key(): PushKeyDto {
    return { publicKey: this.notify.publicKey() };
  }

  @Post('subscriptions')
  @HttpCode(204)
  @ApiNoContentResponse()
  async subscribe(@Body() body: PushSubscriptionDto): Promise<void> {
    await this.notify.subscribe(body);
  }

  @Delete('subscriptions')
  @HttpCode(204)
  @ApiNoContentResponse()
  async unsubscribe(@Body() body: PushUnsubscribeDto): Promise<void> {
    await this.notify.unsubscribe(body.endpoint);
  }
}
