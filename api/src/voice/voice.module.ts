import { Module } from '@nestjs/common';
import { ModelModule } from '../model/model.module.js';
import { VoiceAppController } from './controllers/app.controller.js';
import { SpeechQuery } from './query/speech.server.js';
import { TranscriptionQuery } from './query/transcription.server.js';
import { VoiceConfig } from './voice.config.js';
import { VoiceService } from './voice.service.js';

@Module({
  imports: [ModelModule],
  controllers: [VoiceAppController],
  providers: [VoiceConfig, VoiceService, SpeechQuery, TranscriptionQuery],
})
export class VoiceModule {}
