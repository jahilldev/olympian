import type { z } from 'zod';
import type { characterSchema, characterUpdateSchema } from './character.schema.js';

export type Character = z.infer<typeof characterSchema>;

export type CharacterUpdateInput = z.infer<typeof characterUpdateSchema>;

/** The file Hermes reads its character from, in the profile directory and in this repo's `hermes/`. */
export const CHARACTER_FILE = 'SOUL.md';

/** The character Achilles ships with. Relative to `api/`. */
export const SHIPPED_CHARACTER_FILE = '../hermes/SOUL.md';

export const CHARACTER_LIMIT = 8000;
