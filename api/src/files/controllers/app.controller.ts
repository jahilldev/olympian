import { Controller, Get, Header, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiProduces } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { FileListingDto, FileQueryDto } from '../files.dto.js';
import { FilesService } from '../files.service.js';

@Controller('api/files')
@UseGuards(AccessGuard)
export class FilesAppController {
  constructor(private readonly files: FilesService) {}

  @Get()
  @ApiOkResponse({ type: FileListingDto })
  list(@Query() query: FileQueryDto): Promise<FileListingDto> {
    return this.files.list(query.path);
  }

  // A file the assistant wrote is never trusted to render on this origin: it is always sent as
  // a download of unknown type, so an HTML file cannot run script against the app's API.
  @Get('content')
  @Header('Content-Type', 'application/octet-stream')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiProduces('application/octet-stream')
  @ApiOkResponse({ description: 'The file, as a download' })
  async content(@Query() query: FileQueryDto): Promise<StreamableFile> {
    const file = await this.files.open(query.path);

    return new StreamableFile(file.content, {
      length: file.size,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    });
  }
}
