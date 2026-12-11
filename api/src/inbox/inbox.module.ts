import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module.js';
import { FlowsModule } from '../flows/flows.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { InboxAppController } from './controllers/app.controller.js';
import { InboxService } from './inbox.service.js';

@Module({
  imports: [ChatModule, FlowsModule, ProjectsModule],
  controllers: [InboxAppController],
  providers: [InboxService],
})
export class InboxModule {}
