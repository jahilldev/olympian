import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { MemoryDto, MemoryUpdateDto } from '../memory.dto.js';
import { MemoryService } from '../memory.service.js';

@Controller('api/memory')
@UseGuards(AccessGuard)
export class MemoryAppController {
  constructor(private readonly memory: MemoryService) {}

  @Get()
  @ApiOkResponse({ type: MemoryDto })
  read(): Promise<MemoryDto> {
    return this.memory.read();
  }

  @Put()
  @ApiOkResponse({ type: MemoryDto })
  update(@Body() body: MemoryUpdateDto): Promise<MemoryDto> {
    return this.memory.update(body);
  }
}
