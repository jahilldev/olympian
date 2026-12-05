import { Module } from '@nestjs/common';
import { NotifyModule } from '../notify/notify.module.js';
import { ScheduleAppController } from './controllers/app.controller.js';
import { JobDeleteMutation } from './query/job-delete.hermes.js';
import { JobListQuery } from './query/job-list.hermes.js';
import { JobWriteMutation } from './query/job-write.hermes.js';
import { ScheduleService } from './schedule.service.js';

@Module({
  imports: [NotifyModule],
  controllers: [ScheduleAppController],
  providers: [ScheduleService, JobDeleteMutation, JobListQuery, JobWriteMutation],
})
export class ScheduleModule {}
