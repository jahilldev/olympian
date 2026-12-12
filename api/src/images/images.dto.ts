import { createZodDto } from 'nestjs-zod';
import { imageFileQuerySchema, webImageQuerySchema } from './images.schema.js';

export class WebImageQueryDto extends createZodDto(webImageQuerySchema) {}

export class ImageFileQueryDto extends createZodDto(imageFileQuerySchema) {}
