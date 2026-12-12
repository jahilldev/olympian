import type { z } from 'zod';
import type { webImageQuerySchema } from './images.schema.js';

/** The folder, in a project's folder or at the workspace root, that holds the pictures kept for it. */
export const IMAGES_DIRECTORY = 'images';

/** A kept picture's longest side, in pixels: the width of a wide screen, never enlarged to it. */
export const IMAGE_LONG_EDGE = 1600;

export const IMAGE_QUALITY = 78;

/** The most a picture may weigh as it is downloaded, and the most pixels it may decode to. */
export const IMAGE_MAX_BYTES = 25 * 1024 * 1024;
export const IMAGE_MAX_PIXELS = 60_000_000;

export const IMAGE_FETCH_TIMEOUT_MS = 20_000;
export const IMAGE_MAX_REDIRECTS = 4;

/** How a picture is asked for: as a browser would, since some hosts refuse an unnamed client. */
export const IMAGE_FETCH_HEADERS = {
  accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
  'user-agent': 'Mozilla/5.0 (compatible; Olympian image keeper)',
};

export const KEPT_IMAGE_EXTENSION = '.webp';
export const KEPT_IMAGE_TYPE = 'image/webp';

/** How long a browser keeps a kept picture: its name is its address's hash, so it never changes. */
export const KEPT_IMAGE_CACHE = 'private, max-age=31536000, immutable';

/**
 * The workspace pictures a page may show, by extension. SVG is not among them: an SVG opened on
 * this origin could run script against the app's API.
 */
export const IMAGE_CONTENT_TYPES: Record<string, string> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/** A Markdown picture whose address is on the web: the part before it, the address, the part after. */
export const MARKDOWN_WEB_IMAGE_PATTERN =
  /(!\[[^\]\n]*\]\()(https?:\/\/[^\s)]+)((?:\s+"[^"\n]*")?\))/g;

/** A project's folder, as a workspace path, at the start of a path inside it. */
export const PROJECT_FOLDER_PATTERN = /^projects\/[^/]+(?=\/|$)/;

/** Addresses a picture is never fetched from: this machine, its networks and the tailnet. */
export const PRIVATE_SUBNETS: [string, number, 'ipv4' | 'ipv6'][] = [
  ['0.0.0.0', 8, 'ipv4'],
  ['10.0.0.0', 8, 'ipv4'],
  ['100.64.0.0', 10, 'ipv4'],
  ['127.0.0.0', 8, 'ipv4'],
  ['169.254.0.0', 16, 'ipv4'],
  ['172.16.0.0', 12, 'ipv4'],
  ['192.168.0.0', 16, 'ipv4'],
  ['224.0.0.0', 3, 'ipv4'],
  ['::', 128, 'ipv6'],
  ['::1', 128, 'ipv6'],
  ['fc00::', 7, 'ipv6'],
  ['fe80::', 10, 'ipv6'],
];

export type WebImageQuery = z.infer<typeof webImageQuerySchema>;
