import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiExcludeEndpoint, ApiOkResponse } from '@nestjs/swagger';
import { AccessGuard } from '../../access/access.guard.js';
import { SpeechRequestDto, TranscriptDto, VoiceDto } from '../voice.dto.js';
import { MAX_RECORDING_BYTES, SPEECH_CONTENT_TYPE, type Recording } from '../voice.model.js';
import { VoiceService } from '../voice.service.js';

@Controller('api/voice')
@UseGuards(AccessGuard)
export class VoiceAppController {
  constructor(private readonly voice: VoiceService) {}

  @Get()
  @ApiOkResponse({ type: VoiceDto })
  available(): VoiceDto {
    return this.voice.available();
  }

  @Post('transcription')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('recording', { limits: { fileSize: MAX_RECORDING_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiOkResponse({ type: TranscriptDto })
  async transcribe(@UploadedFile() recording: Recording | undefined): Promise<TranscriptDto> {
    return { text: await this.voice.transcribe(recording) };
  }

  @Post('speech')
  @HttpCode(200)
  @ApiExcludeEndpoint()
  async speak(@Body() body: SpeechRequestDto): Promise<StreamableFile> {
    return new StreamableFile(await this.voice.speak(body), { type: SPEECH_CONTENT_TYPE });
  }
}
