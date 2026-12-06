import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module.js';
import { FilesModule } from '../files/files.module.js';
import { NotifyModule } from '../notify/notify.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ScheduleModule } from '../schedule/schedule.module.js';
import { FlowsAppController } from './controllers/app.controller.js';
import { FlowsConfig } from './flows.config.js';
import { FlowsService } from './flows.service.js';

@Module({
  imports: [ChatModule, ScheduleModule, ProjectsModule, FilesModule, NotifyModule],
  controllers: [FlowsAppController],
  providers: [FlowsService, FlowsConfig],
})
export class FlowsModule {}
