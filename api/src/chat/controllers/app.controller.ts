import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  ParseIntPipe,
  type StreamableFile,
  type MessageEvent,
  Param,
  Patch,
  Post,
  Query,
  Sse,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiCreatedResponse,
  ApiExcludeEndpoint,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { type Observable, map } from 'rxjs';
import { AccessGuard } from '../../access/access.guard.js';
import {
  ApprovalDto,
  MessageSendDto,
  RewindDto,
  SearchHitDto,
  SearchQueryDto,
  SessionCreateDto,
  SessionDetailDto,
  CompactDto,
  RunningDto,
  SessionDto,
  SessionUpdateDto,
  SteerDto,
} from '../chat.dto.js';
import { ChatService } from '../chat.service.js';

@Controller('api/chat/sessions')
@UseGuards(AccessGuard)
export class ChatAppController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  @ApiOkResponse({ type: SessionDto, isArray: true })
  list(): Promise<SessionDto[]> {
    return this.chat.listSessions();
  }

  @Post()
  @ApiCreatedResponse({ type: SessionDto })
  create(@Body() body: SessionCreateDto): Promise<SessionDto> {
    return this.chat.createSession(body);
  }

  @Get('running')
  @ApiOkResponse({ type: RunningDto })
  running(): RunningDto {
    return { running: this.chat.runningCount() };
  }

  @Sse('changes')
  @ApiExcludeEndpoint()
  changes(): Observable<MessageEvent> {
    return this.chat.followChanges().pipe(map((change) => ({ data: change })));
  }

  @Get('search')
  @ApiOkResponse({ type: SearchHitDto, isArray: true })
  search(@Query() query: SearchQueryDto): Promise<SearchHitDto[]> {
    return this.chat.search(query.q);
  }

  @Get(':sessionId')
  @ApiOkResponse({ type: SessionDetailDto })
  get(@Param('sessionId') sessionId: string): Promise<SessionDetailDto> {
    return this.chat.getSession(sessionId);
  }

  @Patch(':sessionId')
  @ApiOkResponse({ type: SessionDto })
  update(
    @Param('sessionId') sessionId: string,
    @Body() body: SessionUpdateDto,
  ): Promise<SessionDto> {
    return this.chat.updateSession(sessionId, body);
  }

  @Post(':sessionId/duplicate')
  @ApiCreatedResponse({ type: SessionDto })
  duplicate(@Param('sessionId') sessionId: string): Promise<SessionDto> {
    return this.chat.duplicateSession(sessionId);
  }

  @Delete(':sessionId')
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@Param('sessionId') sessionId: string): Promise<void> {
    await this.chat.deleteSession(sessionId);
  }

  @Post(':sessionId/messages')
  @HttpCode(202)
  @ApiAcceptedResponse({ description: 'The reply has started; follow it on the run stream' })
  async send(@Param('sessionId') sessionId: string, @Body() body: MessageSendDto): Promise<void> {
    await this.chat.sendMessage(sessionId, body);
  }

  @Get(':sessionId/messages/:messageId/images/:index')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, max-age=86400')
  @ApiExcludeEndpoint()
  image(
    @Param('sessionId') sessionId: string,
    @Param('messageId') messageId: string,
    @Param('index', ParseIntPipe) index: number,
  ): Promise<StreamableFile> {
    return this.chat.openImage({ sessionId, messageId, index });
  }

  @Post(':sessionId/rewind')
  @HttpCode(204)
  @ApiNoContentResponse()
  async rewind(@Param('sessionId') sessionId: string, @Body() body: RewindDto): Promise<void> {
    await this.chat.rewind(sessionId, body);
  }

  @Post(':sessionId/compact')
  @HttpCode(202)
  @ApiAcceptedResponse()
  compact(@Param('sessionId') sessionId: string, @Body() body: CompactDto): void {
    this.chat.compact(sessionId, body);
  }

  @Post(':sessionId/approval')
  @HttpCode(204)
  @ApiNoContentResponse()
  async approval(@Param('sessionId') sessionId: string, @Body() body: ApprovalDto): Promise<void> {
    await this.chat.answerApproval(sessionId, body);
  }

  @Post(':sessionId/steer')
  @HttpCode(204)
  @ApiNoContentResponse()
  async steer(@Param('sessionId') sessionId: string, @Body() body: SteerDto): Promise<void> {
    await this.chat.steerRun(sessionId, body);
  }

  @Post(':sessionId/stop')
  @HttpCode(204)
  @ApiNoContentResponse()
  async stop(@Param('sessionId') sessionId: string): Promise<void> {
    await this.chat.stopRun(sessionId);
  }

  @Sse(':sessionId/run')
  @ApiExcludeEndpoint()
  run(@Param('sessionId') sessionId: string): Observable<MessageEvent> {
    return this.chat.followRun(sessionId).pipe(map((event) => ({ data: event })));
  }
}
