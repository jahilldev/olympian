import { Injectable, NotFoundException } from '@nestjs/common';
import { createReadStream, type ReadStream } from 'node:fs';
import { readdir, realpath, stat } from 'node:fs/promises';
import { basename, join, relative, resolve } from 'node:path';
import { FilesConfig } from './files.config.js';
import type { FileEntry, FileListing } from './files.model.js';
import { isInside, sortedEntries } from './files.utility.js';

@Injectable()
export class FilesService {
  constructor(private readonly config: FilesConfig) {}

  /**
   * What a workspace directory holds. A workspace that does not exist yet lists as empty.
   *
   * @throws NotFoundException when the path is not a directory inside the workspace.
   */
  async list(path: string): Promise<FileListing> {
    const workspace = await this.workspaceRoot();

    if (!workspace) {
      return { path: '', entries: [] };
    }

    const directory = await this.resolveInside(workspace, path);
    const names = await readdir(directory).catch(() => {
      throw new NotFoundException('No such folder in the workspace');
    });

    const entries = await Promise.all(
      names.map((name) => this.entry(workspace, join(directory, name))),
    );

    return {
      path: relative(workspace, directory),
      entries: sortedEntries(entries.filter((entry) => entry !== null)),
    };
  }

  /**
   * Opens a workspace file for reading.
   *
   * @throws NotFoundException when the path is not a file inside the workspace.
   */
  async open(path: string): Promise<{ name: string; size: number; content: ReadStream }> {
    const workspace = await this.workspaceRoot();

    if (!workspace) {
      throw new NotFoundException('No such file in the workspace');
    }

    const file = await this.resolveInside(workspace, path);
    const fileStat = await stat(file);

    if (!fileStat.isFile()) {
      throw new NotFoundException('No such file in the workspace');
    }

    return { name: basename(file), size: fileStat.size, content: createReadStream(file) };
  }

  private workspaceRoot(): Promise<string | null> {
    return realpath(this.config.workspace).catch(() => null);
  }

  /**
   * The real location of a workspace path. Links are followed before the check, so a link the
   * assistant made inside the workspace cannot lead a reader out of it.
   */
  private async resolveInside(workspace: string, path: string): Promise<string> {
    const location = await realpath(resolve(workspace, path)).catch(() => null);

    if (!location || !isInside(workspace, location)) {
      throw new NotFoundException('No such path in the workspace');
    }

    return location;
  }

  private async entry(workspace: string, location: string): Promise<FileEntry | null> {
    const entryStat = await stat(location).catch(() => null);

    if (!entryStat) {
      return null;
    }

    return {
      name: basename(location),
      path: relative(workspace, location),
      directory: entryStat.isDirectory(),
      size: entryStat.isDirectory() ? 0 : entryStat.size,
      modifiedAt: entryStat.mtime.toISOString(),
    };
  }
}
