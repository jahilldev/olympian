import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { ConnectionCreateDto, ConnectionDto } from '../connections.dto.js';
import { ConnectionsService } from '../connections.service.js';

@Controller('api/connections')
@UseGuards(AccessGuard)
export class ConnectionsAppController {
  constructor(private readonly connections: ConnectionsService) {}

  @Get()
  @ApiOkResponse({ type: ConnectionDto, isArray: true })
  list(): Promise<ConnectionDto[]> {
    return this.connections.list();
  }

  @Post()
  @ApiCreatedResponse({ type: ConnectionDto, isArray: true })
  add(@Body() body: ConnectionCreateDto): Promise<ConnectionDto[]> {
    return this.connections.add(body);
  }

  @Delete(':name')
  @ApiOkResponse({ type: ConnectionDto, isArray: true })
  remove(@Param('name') name: string): Promise<ConnectionDto[]> {
    return this.connections.remove(name);
  }
}
