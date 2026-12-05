import { Module } from '@nestjs/common';
import { NotifyModule } from '../notify/notify.module.js';
import { ChatService } from './chat.service.js';
import { ChatAppController } from './controllers/app.controller.js';
import { RunSteerMutation } from './query/run-steer.hermes.js';
import { SessionChatMutation } from './query/session-chat.hermes.js';
import { SessionDeleteMutation } from './query/session-delete.hermes.js';
import { SessionMessagesQuery } from './query/session-messages.hermes.js';
import { SessionReadQuery } from './query/session-read.hermes.js';
import { SessionWriteMutation } from './query/session-write.hermes.js';

@Module({
  imports: [NotifyModule],
  controllers: [ChatAppController],
  providers: [
    ChatService,
    RunSteerMutation,
    SessionChatMutation,
    SessionDeleteMutation,
    SessionMessagesQuery,
    SessionReadQuery,
    SessionWriteMutation,
  ],
})
export class ChatModule {}
