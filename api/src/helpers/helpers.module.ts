import { Module } from '@nestjs/common';
import { HelpersHookController } from './controllers/hook.controller.js';
import { HelpersService } from './helpers.service.js';
import { ActiveDelegationsQuery } from './query/active-delegations.hermes.js';

@Module({
  controllers: [HelpersHookController],
  providers: [HelpersService, ActiveDelegationsQuery],
  exports: [HelpersService],
})
export class HelpersModule {}
