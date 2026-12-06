import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import {
  ConnectionCreateDto,
  ConnectionDto,
  ConnectionSuggestionDto,
  ConnectionUpdateDto,
} from '../connections.dto.js';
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

  @Get('suggestions')
  @ApiOkResponse({ type: ConnectionSuggestionDto, isArray: true })
  suggestions(): Promise<ConnectionSuggestionDto[]> {
    return this.connections.suggestions();
  }

  @Post()
  @ApiCreatedResponse({ type: ConnectionDto, isArray: true })
  add(@Body() body: ConnectionCreateDto): Promise<ConnectionDto[]> {
    return this.connections.add(body);
  }

  @Patch(':name')
  @ApiOkResponse({ type: ConnectionDto, isArray: true })
  update(@Param('name') name: string, @Body() body: ConnectionUpdateDto): Promise<ConnectionDto[]> {
    return this.connections.update(name, body);
  }

  @Delete(':name')
  @ApiOkResponse({ type: ConnectionDto, isArray: true })
  remove(@Param('name') name: string): Promise<ConnectionDto[]> {
    return this.connections.remove(name);
  }
}
