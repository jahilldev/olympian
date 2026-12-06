import { Module } from '@nestjs/common';
import { ActivityConfig } from './activity.config.js';
import { ActivityService } from './activity.service.js';
import { ActivityAppController } from './controllers/app.controller.js';

@Module({
  controllers: [ActivityAppController],
  providers: [ActivityConfig, ActivityService],
  exports: [ActivityService],
})
export class ActivityModule {}
