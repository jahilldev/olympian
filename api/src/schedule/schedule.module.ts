import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { ModelModule } from '../model/model.module.js';
import { NotifyModule } from '../notify/notify.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ScheduleAppController } from './controllers/app.controller.js';
import { ScheduleHookController } from './controllers/hook.controller.js';
import { ScheduleConfig } from './schedule.config.js';
import { JobDeleteMutation } from './query/job-delete.hermes.js';
import { JobListQuery } from './query/job-list.hermes.js';
import { JobModelMutation } from './query/job-model.hermes.js';
import { JobWriteMutation } from './query/job-write.hermes.js';
import { ScheduleService } from './schedule.service.js';

@Module({
  imports: [NotifyModule, FilesModule, ModelModule, ProjectsModule],
  controllers: [ScheduleAppController, ScheduleHookController],
  providers: [
    ScheduleConfig,
    ScheduleService,
    JobDeleteMutation,
    JobListQuery,
    JobModelMutation,
    JobWriteMutation,
  ],
  exports: [ScheduleService],
})
export class ScheduleModule {}
