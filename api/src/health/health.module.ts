import { Module } from '@nestjs/common';
import { ModelModule } from '../model/model.module.js';
import { HealthAppController } from './controllers/app.controller.js';
import { HealthPublicController } from './controllers/public.controller.js';
import { HealthService } from './health.service.js';

@Module({
  imports: [ModelModule],
  controllers: [HealthPublicController, HealthAppController],
  providers: [HealthService],
})
export class HealthModule {}
