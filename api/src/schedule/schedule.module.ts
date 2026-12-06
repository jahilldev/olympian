import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { ModelModule } from '../model/model.module.js';
import { NotifyModule } from '../notify/notify.module.js';
import { ScheduleAppController } from './controllers/app.controller.js';
import { JobDeleteMutation } from './query/job-delete.hermes.js';
import { JobListQuery } from './query/job-list.hermes.js';
import { JobModelMutation } from './query/job-model.hermes.js';
import { JobWriteMutation } from './query/job-write.hermes.js';
import { ScheduleService } from './schedule.service.js';

@Module({
  imports: [NotifyModule, FilesModule, ModelModule],
  controllers: [ScheduleAppController],
  providers: [ScheduleService, JobDeleteMutation, JobListQuery, JobModelMutation, JobWriteMutation],
  exports: [ScheduleService],
})
export class ScheduleModule {}
