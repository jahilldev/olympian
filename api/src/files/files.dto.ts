import { createZodDto } from 'nestjs-zod';
import {
  fileEntrySchema,
  fileListingSchema,
  fileQuerySchema,
  shareSchema,
} from './files.schema.js';

export class FileQueryDto extends createZodDto(fileQuerySchema) {}

export class FileListingDto extends createZodDto(fileListingSchema) {}

export class FileEntryDto extends createZodDto(fileEntrySchema) {}

export class ShareDto extends createZodDto(shareSchema) {}
