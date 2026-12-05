import { homedir } from 'node:os';
import { isAbsolute, relative, resolve } from 'node:path';
import type { FileEntry } from './files.model.js';

export function expandHome(path: string): string {
  return path.startsWith('~')
    ? resolve(homedir(), path.slice(1).replace(/^\/+/, ''))
    : resolve(path);
}

/** Whether `path` is the directory `root` or somewhere beneath it. Both must be absolute. */
export function isInside(root: string, path: string): boolean {
  const fromRoot = relative(root, path);

  return fromRoot === '' || (!fromRoot.startsWith('..') && !isAbsolute(fromRoot));
}

/** Directories first, then by name, as a file browser lists them. */
export function sortedEntries(entries: FileEntry[]): FileEntry[] {
  return [...entries].sort(
    (first, second) =>
      Number(second.directory) - Number(first.directory) || first.name.localeCompare(second.name),
  );
}
