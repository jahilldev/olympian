import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import {
  ConnectionCreateDto,
  ConnectionDto,
  ConnectionSuggestionDto,
  ConnectionUpdateDto,
  SignInDto,
  SignInRedirectDto,
  SignInStartDto,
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

  @Post('sign-ins')
  @ApiCreatedResponse({ type: SignInDto })
  startSignIn(@Body() body: SignInStartDto): Promise<SignInDto> {
    return this.connections.startSignIn(body);
  }

  @Get('sign-ins/:name')
  @ApiOkResponse({ type: SignInDto })
  signIn(@Param('name') name: string): SignInDto {
    return this.connections.signIn(name);
  }

  @Post('sign-ins/:name/redirect')
  @HttpCode(200)
  @ApiOkResponse({ type: SignInDto })
  sendSignInRedirect(@Param('name') name: string, @Body() body: SignInRedirectDto): SignInDto {
    return this.connections.sendSignInRedirect(name, body.url);
  }

  @Delete('sign-ins/:name')
  @HttpCode(204)
  @ApiNoContentResponse()
  cancelSignIn(@Param('name') name: string): Promise<void> {
    return this.connections.cancelSignIn(name);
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
