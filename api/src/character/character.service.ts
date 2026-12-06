import { Injectable } from '@nestjs/common';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { HermesConfig } from '../hermes/hermes.config.js';
import { CharacterConfig } from './character.config.js';
import {
  CHARACTER_FILE,
  CHARACTER_LIMIT,
  type Character,
  type CharacterUpdateInput,
} from './character.model.js';

/**
 * How the assistant is told to be. The changed character is kept in this server's data folder,
 * which is what a backup and `setup.sh` read; the copy in the Hermes profile is what Hermes reads.
 */
@Injectable()
export class CharacterService {
  constructor(
    private readonly config: CharacterConfig,
    private readonly hermesConfig: HermesConfig,
  ) {}

  async read(): Promise<Character> {
    const changedText = await readFile(this.config.changedFile, 'utf8').catch(() => null);
    const text = changedText ?? (await readFile(this.config.shippedFile, 'utf8').catch(() => ''));

    return { text: text.trim(), changed: changedText !== null, limit: CHARACTER_LIMIT };
  }

  /**
   * Replaces the character. Hermes reads it when a chat starts, so a chat already open keeps
   * the one it started with.
   */
  async update(input: CharacterUpdateInput): Promise<Character> {
    await this.write(this.config.changedFile, `${input.text}\n`);
    await this.write(this.profileFile(), `${input.text}\n`);

    return this.read();
  }

  /** Goes back to the character Olympian ships with. */
  async reset(): Promise<Character> {
    await rm(this.config.changedFile, { force: true });
    await this.write(this.profileFile(), await readFile(this.config.shippedFile, 'utf8'));

    return this.read();
  }

  private profileFile(): string {
    return join(this.hermesConfig.home, CHARACTER_FILE);
  }

  private async write(file: string, fileText: string): Promise<void> {
    const temporaryFile = join(dirname(file), `.${CHARACTER_FILE}.tmp`);

    await mkdir(dirname(file), { recursive: true });
    // Written beside the file and renamed over it, so Hermes never reads half a character.
    await writeFile(temporaryFile, fileText, 'utf8');
    await rename(temporaryFile, file);
  }
}
