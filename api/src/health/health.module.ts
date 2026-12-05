import { Module } from '@nestjs/common';
import { HealthPublicController } from './controllers/public.controller.js';

@Module({ controllers: [HealthPublicController] })
export class HealthModule {}
