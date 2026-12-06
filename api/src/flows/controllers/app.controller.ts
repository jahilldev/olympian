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
  FlowCreateDto,
  FlowDto,
  FlowRunDto,
  FlowStartDto,
  FlowUpdateDto,
  HandoverAnswerDto,
} from '../flows.dto.js';
import { FlowsService } from '../flows.service.js';

@Controller('api/flows')
@UseGuards(AccessGuard)
export class FlowsAppController {
  constructor(private readonly flows: FlowsService) {}

  @Get()
  @ApiOkResponse({ type: FlowDto, isArray: true })
  list(): Promise<FlowDto[]> {
    return this.flows.list();
  }

  @Post()
  @ApiCreatedResponse({ type: FlowDto })
  create(@Body() body: FlowCreateDto): Promise<FlowDto> {
    return this.flows.create(body);
  }

  @Patch(':flowId')
  @ApiOkResponse({ type: FlowDto })
  update(@Param('flowId') flowId: string, @Body() body: FlowUpdateDto): Promise<FlowDto> {
    return this.flows.update(flowId, body);
  }

  @Delete(':flowId')
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@Param('flowId') flowId: string): Promise<void> {
    await this.flows.remove(flowId);
  }

  @Get(':flowId/runs')
  @ApiOkResponse({ type: FlowRunDto, isArray: true })
  runs(@Param('flowId') flowId: string): Promise<FlowRunDto[]> {
    return this.flows.listRuns(flowId);
  }

  @Post(':flowId/run')
  @ApiCreatedResponse({ type: FlowRunDto })
  run(@Param('flowId') flowId: string, @Body() body: FlowStartDto): Promise<FlowRunDto> {
    return this.flows.start(flowId, body);
  }

  @Post(':flowId/runs/:runId/stop')
  @HttpCode(200)
  @ApiOkResponse({ type: FlowRunDto })
  stop(@Param('flowId') flowId: string, @Param('runId') runId: string): Promise<FlowRunDto> {
    return this.flows.stop(flowId, runId);
  }

  @Post(':flowId/runs/:runId/handover')
  @HttpCode(200)
  @ApiOkResponse({ type: FlowRunDto })
  answerHandover(
    @Param('flowId') flowId: string,
    @Param('runId') runId: string,
    @Body() body: HandoverAnswerDto,
  ): Promise<FlowRunDto> {
    return this.flows.answerHandover(
      { flowId, runId, targetFlowId: body.targetFlowId },
      body.start,
    );
  }
}
