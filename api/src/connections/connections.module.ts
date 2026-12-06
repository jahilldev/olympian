import { Module } from '@nestjs/common';
import { ChatModule } from '../chat/chat.module.js';
import { ConnectionsConfig } from './connections.config.js';
import { ConnectionsService } from './connections.service.js';
import { ConnectionsAppController } from './controllers/app.controller.js';
import { ConnectionCatalogueQuery } from './query/connection-catalogue.hermes.js';
import { ConnectionProbeQuery } from './query/connection-probe.mcp.js';

@Module({
  imports: [ChatModule],
  controllers: [ConnectionsAppController],
  providers: [
    ConnectionsConfig,
    ConnectionsService,
    ConnectionProbeQuery,
    ConnectionCatalogueQuery,
  ],
})
export class ConnectionsModule {}
