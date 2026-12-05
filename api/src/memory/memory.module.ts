import { Module } from '@nestjs/common';
import { MemoryAppController } from './controllers/app.controller.js';
import { MemoryService } from './memory.service.js';

@Module({ controllers: [MemoryAppController], providers: [MemoryService] })
export class MemoryModule {}
