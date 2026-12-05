import { Module } from '@nestjs/common';
import { NotifyAppController } from './controllers/app.controller.js';
import { NotifyConfig } from './notify.config.js';
import { NotifyService } from './notify.service.js';

@Module({
  controllers: [NotifyAppController],
  providers: [NotifyConfig, NotifyService],
  exports: [NotifyService],
})
export class NotifyModule {}
