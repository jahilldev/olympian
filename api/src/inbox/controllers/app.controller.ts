import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { InboxDto } from '../inbox.dto.js';
import { InboxService } from '../inbox.service.js';

@Controller('api/inbox')
@UseGuards(AccessGuard)
export class InboxAppController {
  constructor(private readonly inbox: InboxService) {}

  @Get()
  @ApiOkResponse({ type: InboxDto })
  read(): Promise<InboxDto> {
    return this.inbox.read();
  }
}
