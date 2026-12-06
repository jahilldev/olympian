import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import {
  CloudCreditDto,
  CloudKeyDto,
  CloudModelDto,
  CloudModelIdDto,
  CloudSearchDto,
  ModelOverviewDto,
} from '../model.dto.js';
import { ModelService } from '../model.service.js';

@Controller('api/model')
@UseGuards(AccessGuard)
export class ModelAppController {
  constructor(private readonly model: ModelService) {}

  @Get()
  @ApiOkResponse({ type: ModelOverviewDto })
  overview(): Promise<ModelOverviewDto> {
    return this.model.overview();
  }

  @Get('cloud/search')
  @ApiOkResponse({ type: CloudModelDto, isArray: true })
  searchCloud(@Query() query: CloudSearchDto): Promise<CloudModelDto[]> {
    return this.model.searchCloud(query.query);
  }

  @Get('cloud/credit')
  @ApiOkResponse({ type: CloudCreditDto })
  async cloudCredit(): Promise<CloudCreditDto> {
    return { remaining: await this.model.cloudCreditRemaining() };
  }

  @Put('cloud/key')
  @ApiOkResponse({ type: ModelOverviewDto })
  saveCloudKey(@Body() body: CloudKeyDto): Promise<ModelOverviewDto> {
    return this.model.saveCloudKey(body.key);
  }

  @Delete('cloud/key')
  @ApiOkResponse({ type: ModelOverviewDto })
  removeCloudKey(): Promise<ModelOverviewDto> {
    return this.model.removeCloudKey();
  }

  @Post('cloud/shortlist')
  @HttpCode(200)
  @ApiOkResponse({ type: ModelOverviewDto })
  shortlist(@Body() body: CloudModelIdDto): Promise<ModelOverviewDto> {
    return this.model.shortlistCloudModel(body.id);
  }

  @Post('cloud/shortlist/remove')
  @HttpCode(200)
  @ApiOkResponse({ type: ModelOverviewDto })
  unlist(@Body() body: CloudModelIdDto): Promise<ModelOverviewDto> {
    return this.model.unlistCloudModel(body.id);
  }
}
