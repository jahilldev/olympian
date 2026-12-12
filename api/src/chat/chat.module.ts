import { ActivityModule } from '../activity/activity.module.js';
import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { HelpersModule } from '../helpers/helpers.module.js';
import { ImagesModule } from '../images/images.module.js';
import { ModelModule } from '../model/model.module.js';
import { UsageModule } from '../usage/usage.module.js';
import { NotifyModule } from '../notify/notify.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ScheduleModule } from '../schedule/schedule.module.js';
import { ChatConfig } from './chat.config.js';
import { ChatService } from './chat.service.js';
import { ChatAppController } from './controllers/app.controller.js';
import { MessageImagesQuery } from './query/message-images.hermes.js';
import { SessionCompactMutation } from './query/session-compact.hermes.js';
import { MessageRewindMutation } from './query/message-rewind.hermes.js';
import { MessageSearchQuery } from './query/message-search.hermes.js';
import { RunApprovalMutation } from './query/run-approval.hermes.js';
import { RunPendingApprovalQuery } from './query/run-pending-approval.hermes.js';
import { RunSteerMutation } from './query/run-steer.hermes.js';
import { RunStopMutation } from './query/run-stop.hermes.js';
import { SessionChatMutation } from './query/session-chat.hermes.js';
import { SessionDeleteMutation } from './query/session-delete.hermes.js';
import { SessionMessagesQuery } from './query/session-messages.hermes.js';
import { SessionReadQuery } from './query/session-read.hermes.js';
import { SessionWriteMutation } from './query/session-write.hermes.js';

@Module({
  imports: [
    ActivityModule,
    NotifyModule,
    FilesModule,
    HelpersModule,
    ImagesModule,
    ModelModule,
    UsageModule,
    ProjectsModule,
    ScheduleModule,
  ],
  controllers: [ChatAppController],
  providers: [
    ChatConfig,
    ChatService,
    MessageImagesQuery,
    MessageRewindMutation,
    SessionCompactMutation,
    MessageSearchQuery,
    RunApprovalMutation,
    RunPendingApprovalQuery,
    RunSteerMutation,
    RunStopMutation,
    SessionChatMutation,
    SessionDeleteMutation,
    SessionMessagesQuery,
    SessionReadQuery,
    SessionWriteMutation,
  ],
  exports: [ChatService],
})
export class ChatModule {}
