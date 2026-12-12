import { createHash } from 'node:crypto';
import { BlockList, isIP } from 'node:net';
import { posix } from 'node:path';
import {
  IMAGES_DIRECTORY,
  KEPT_IMAGE_EXTENSION,
  MARKDOWN_WEB_IMAGE_PATTERN,
  PRIVATE_SUBNETS,
  PROJECT_FOLDER_PATTERN,
} from './images.model.js';

/** Where a picture from this address is kept in a folder: named for the address, so it is kept once. */
export function keptImagePath(folder: string, url: string): string {
  const name = createHash('sha256').update(url).digest('hex').slice(0, 24);

  return posix.join(folder, IMAGES_DIRECTORY, `${name}${KEPT_IMAGE_EXTENSION}`);
}

/** The project folder a workspace path is inside, or null for a path in none. */
export function projectFolderOf(path: string): string | null {
  return PROJECT_FOLDER_PATTERN.exec(path)?.[0] ?? null;
}

/** Whether an IP address is this machine's, a private network's or the tailnet's. */
export function isPrivateAddress(address: string): boolean {
  const family = isIP(address);

  if (family === 0) {
    return true;
  }

  const privateNetworks = new BlockList();

  for (const [network, prefix, type] of PRIVATE_SUBNETS) {
    privateNetworks.addSubnet(network, prefix, type);
  }

  return privateNetworks.check(address, family === 4 ? 'ipv4' : 'ipv6');
}

/** The web addresses of the pictures a Markdown text shows, each once. */
export function markdownWebImages(markdown: string): string[] {
  return [...new Set([...markdown.matchAll(MARKDOWN_WEB_IMAGE_PATTERN)].map((match) => match[2]))];
}

/** The Markdown with each picture it has a kept copy of pointed at that copy instead. */
export function withKeptImages(markdown: string, keptPaths: Record<string, string>): string {
  return markdown.replace(MARKDOWN_WEB_IMAGE_PATTERN, (match, ...[before, url, after]: string[]) =>
    keptPaths[url] ? `${before}${keptPaths[url]}${after}` : match,
  );
}

/** A kept picture's path as a document in the workspace links to it: from the document's folder. */
export function linkedImagePath(documentPath: string, keptPath: string): string {
  return posix.relative(posix.dirname(documentPath), keptPath);
}
