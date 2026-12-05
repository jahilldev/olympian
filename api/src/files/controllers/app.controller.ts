import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Post,
  Query,
  Redirect,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiConsumes,
  ApiCreatedResponse,
  ApiExcludeEndpoint,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiProduces,
} from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { FileEntryDto, FileListingDto, FileQueryDto, ShareDto } from '../files.dto.js';
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_FILES,
  UPLOADS_DIRECTORY,
  type UploadedFile,
} from '../files.model.js';
import { FilesService } from '../files.service.js';
import { sharedText } from '../files.utility.js';

const UPLOAD = FilesInterceptor('files', MAX_UPLOAD_FILES, {
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

@Controller('api/files')
@UseGuards(AccessGuard)
export class FilesAppController {
  constructor(private readonly files: FilesService) {}

  @Get()
  @ApiOkResponse({ type: FileListingDto })
  list(@Query() query: FileQueryDto): Promise<FileListingDto> {
    return this.files.list(query.path);
  }

  @Post()
  @UseInterceptors(UPLOAD)
  @ApiConsumes('multipart/form-data')
  @ApiCreatedResponse({ type: FileEntryDto, isArray: true })
  upload(
    @Query() query: FileQueryDto,
    @UploadedFiles() uploads: UploadedFile[] = [],
  ): Promise<FileEntryDto[]> {
    return this.files.save(query.path, uploads);
  }

  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse()
  async remove(@Query() query: FileQueryDto): Promise<void> {
    await this.files.remove(query.path);
  }

  // Android posts here when something is shared to the installed app (the manifest's
  // share_target). The files are kept, and the app opens on a new chat that carries them.
  @Post('share')
  @UseInterceptors(UPLOAD)
  @Redirect(undefined, 303)
  @ApiExcludeEndpoint()
  async share(@Body() body: ShareDto, @UploadedFiles() uploads: UploadedFile[] = []) {
    const savedEntries = await this.files.save(UPLOADS_DIRECTORY, uploads);
    const opening = new URLSearchParams({ text: sharedText(body) });

    savedEntries.forEach((entry) => opening.append('file', entry.path));

    return { url: `/?${opening.toString()}` };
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
