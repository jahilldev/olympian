import { Global, Module } from '@nestjs/common';
import { AccessConfig } from './access.config.js';
import { AccessGuard } from './access.guard.js';

@Global()
@Module({
  providers: [AccessConfig, AccessGuard],
  exports: [AccessConfig, AccessGuard],
})
export class AccessModule {}
