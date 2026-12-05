import { createZodDto } from 'nestjs-zod';
import { fileListingSchema, fileQuerySchema } from './files.schema.js';

export class FileQueryDto extends createZodDto(fileQuerySchema) {}

export class FileListingDto extends createZodDto(fileListingSchema) {}
