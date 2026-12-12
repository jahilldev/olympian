import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiProduces } from '@nestjs/swagger';
import type { Response } from 'express';
import { extname } from 'node:path';
import { AccessGuard } from '../../access/access.guard.js';
import { FilesService } from '../../files/files.service.js';
import { ImageFileQueryDto, WebImageQueryDto } from '../images.dto.js';
import { IMAGE_CONTENT_TYPES, KEPT_IMAGE_CACHE, KEPT_IMAGE_TYPE } from '../images.model.js';
import { ImagesService } from '../images.service.js';

@Controller('api/images')
@UseGuards(AccessGuard)
export class ImagesAppController {
  constructor(
    private readonly images: ImagesService,
    private readonly files: FilesService,
  ) {}

  // A picture that cannot be kept is sent on to its own address, so the page shows it as it
  // would have without this route, or takes it out when that fails too.
  @Get('web')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiProduces(KEPT_IMAGE_TYPE)
  @ApiOkResponse({ description: 'The kept copy of a picture on the web' })
  async web(
    @Query() query: WebImageQueryDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile | undefined> {
    const keptPath = await this.images.kept(query).catch(() => null);

    if (!keptPath) {
      response.redirect(302, query.url);

      return undefined;
    }

    const file = await this.files.open(keptPath);

    response.setHeader('Cache-Control', KEPT_IMAGE_CACHE);

    return new StreamableFile(file.content, { type: KEPT_IMAGE_TYPE, length: file.size });
  }

  @Get('file')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, no-cache')
  @ApiProduces(...Object.values(IMAGE_CONTENT_TYPES))
  @ApiOkResponse({ description: 'A picture in the workspace' })
  async file(@Query() query: ImageFileQueryDto): Promise<StreamableFile> {
    const type = IMAGE_CONTENT_TYPES[extname(query.path).toLowerCase()];

    if (!type) {
      throw new NotFoundException('Not a picture this app shows');
    }

    const file = await this.files.open(query.path);

    return new StreamableFile(file.content, { type, length: file.size });
  }
}
