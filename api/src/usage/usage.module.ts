import { Module } from '@nestjs/common';
import { UsageConfig } from './usage.config.js';
import { UsageService } from './usage.service.js';

@Module({
  providers: [UsageConfig, UsageService],
  exports: [UsageService],
})
export class UsageModule {}
