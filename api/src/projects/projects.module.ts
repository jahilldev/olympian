import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { ProjectsAppController } from './controllers/app.controller.js';
import { ProjectsConfig } from './projects.config.js';
import { ProjectsService } from './projects.service.js';

@Module({
  imports: [FilesModule],
  controllers: [ProjectsAppController],
  providers: [ProjectsConfig, ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
