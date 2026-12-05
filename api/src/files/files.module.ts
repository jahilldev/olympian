import { Module } from '@nestjs/common';
import { FilesAppController } from './controllers/app.controller.js';
import { FilesConfig } from './files.config.js';
import { FilesService } from './files.service.js';

@Module({
  controllers: [FilesAppController],
  providers: [FilesConfig, FilesService],
  exports: [FilesService],
})
export class FilesModule {}
