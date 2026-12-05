import { createZodDto } from 'nestjs-zod';
import { characterSchema, characterUpdateSchema } from './character.schema.js';

export class CharacterDto extends createZodDto(characterSchema) {}

export class CharacterUpdateDto extends createZodDto(characterUpdateSchema) {}
