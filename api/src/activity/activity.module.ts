import { Module } from '@nestjs/common';
import { ActivityConfig } from './activity.config.js';
import { ActivityService } from './activity.service.js';
import { ActivityAppController } from './controllers/app.controller.js';
import { ActivityHookController } from './controllers/hook.controller.js';

@Module({
  controllers: [ActivityAppController, ActivityHookController],
  providers: [ActivityConfig, ActivityService],
  exports: [ActivityService],
})
export class ActivityModule {}
