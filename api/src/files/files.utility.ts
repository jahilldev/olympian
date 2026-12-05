import { homedir } from 'node:os';
import { isAbsolute, relative, resolve } from 'node:path';
import { FILE_NAME_LENGTH, type FileEntry, type ShareInput } from './files.model.js';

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

/**
 * An uploaded file's name made safe to write: no folders, no leading dots, nothing a shell would
 * trip on, and short. Browsers send names as latin1 bytes of UTF-8, which is undone first.
 */
export function safeFileName(uploadedName: string): string {
  const decodedName = Buffer.from(uploadedName, 'latin1').toString('utf8');
  const lastSegment = decodedName.split(/[\\/]/).at(-1) ?? '';
  const cleanName = lastSegment
    .replace(/[^\p{L}\p{N}._ -]/gu, '_')
    .replace(/^\.+/, '')
    .trim();

  return cleanName.slice(-FILE_NAME_LENGTH) || 'file';
}

/** `report.pdf` → `report-2.pdf`: the name tried when one is taken. */
export function numberedFileName(fileName: string, copyNumber: number): string {
  const dotIndex = fileName.lastIndexOf('.');

  return dotIndex > 0
    ? `${fileName.slice(0, dotIndex)}-${copyNumber}${fileName.slice(dotIndex)}`
    : `${fileName}-${copyNumber}`;
}

/** The workspace paths a text names, relative to the workspace, each once, in the order met. */
export function mentionedPaths(text: string, agentRoot: string): string[] {
  const escapedRoot = agentRoot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pathPattern = new RegExp(`${escapedRoot}/([^\\s\`'"<>()\\[\\]*]+)`, 'g');
  const paths = [...text.matchAll(pathPattern)].map((match) => match[1].replace(/[.,;:!?]+$/, ''));

  return [...new Set(paths.filter(Boolean))];
}

/** What another app shared, as the message it starts: its title, text and link on their own lines. */
export function sharedText(share: ShareInput): string {
  const parts = [share.title, share.text, share.url].map((part) => part?.trim() ?? '');

  return parts.filter((part, index) => part && parts.indexOf(part) === index).join('\n');
}
