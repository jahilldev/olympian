import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { ImagesAppController } from './controllers/app.controller.js';
import { ImagesService } from './images.service.js';

@Module({
  imports: [FilesModule],
  controllers: [ImagesAppController],
  providers: [ImagesService],
  exports: [ImagesService],
})
export class ImagesModule {}
