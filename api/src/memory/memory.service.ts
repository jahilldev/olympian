import { BadRequestException, Injectable } from '@nestjs/common';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HermesConfig } from '../hermes/hermes.config.js';
import {
  MEMORY_DIRECTORY,
  MEMORY_STORES,
  type Memory,
  type MemoryStoreName,
  type MemoryUpdateInput,
} from './memory.model.js';
import { memoryFileText, memoryStore } from './memory.utility.js';

@Injectable()
export class MemoryService {
  constructor(private readonly hermesConfig: HermesConfig) {}

  /** What the assistant carries from one conversation to the next. */
  async read(): Promise<Memory> {
    const [notes, user] = await Promise.all([this.readStore('notes'), this.readStore('user')]);

    return { notes, user };
  }

  /**
   * Replaces one store's entries. Hermes reads memory when a session starts, so a conversation
   * already open keeps what it started with.
   *
   * @throws BadRequestException when the entries exceed what the store may hold.
   */
  async update(input: MemoryUpdateInput): Promise<Memory> {
    const { fileName, limit } = MEMORY_STORES[input.store];
    const fileText = memoryFileText(input.entries);

    if (fileText.length > limit) {
      throw new BadRequestException(
        `That is ${fileText.length} characters; this memory holds ${limit}`,
      );
    }

    const directory = join(this.hermesConfig.home, MEMORY_DIRECTORY);
    const temporaryFile = join(directory, `.${fileName}.tmp`);

    await mkdir(directory, { recursive: true });
    // Written beside the file and renamed over it, so Hermes never reads half a memory.
    await writeFile(temporaryFile, fileText, 'utf8');
    await rename(temporaryFile, join(directory, fileName));

    return this.read();
  }

  private async readStore(store: MemoryStoreName) {
    const { fileName, limit } = MEMORY_STORES[store];
    const fileText = await readFile(
      join(this.hermesConfig.home, MEMORY_DIRECTORY, fileName),
      'utf8',
    ).catch(() => '');

    return memoryStore(fileText, limit);
  }
}
