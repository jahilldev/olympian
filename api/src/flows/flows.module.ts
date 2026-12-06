import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module.js';
import { FilesModule } from '../files/files.module.js';
import { NotifyModule } from '../notify/notify.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ScheduleModule } from '../schedule/schedule.module.js';
import { UsageModule } from '../usage/usage.module.js';
import { FlowsAppController } from './controllers/app.controller.js';
import { FlowsHookController } from './controllers/hook.controller.js';
import { FlowsConfig } from './flows.config.js';
import { FlowsService } from './flows.service.js';
import { LatestReleaseQuery } from './query/latest-release.github.js';

@Module({
  imports: [ChatModule, ScheduleModule, ProjectsModule, FilesModule, NotifyModule, UsageModule],
  controllers: [FlowsAppController, FlowsHookController],
  providers: [FlowsService, FlowsConfig, LatestReleaseQuery],
  exports: [FlowsService],
})
export class FlowsModule {}
