import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { lookup } from 'node:dns/promises';
import sharp from 'sharp';
import { FilesService } from '../files/files.service.js';
import {
  IMAGE_FETCH_HEADERS,
  IMAGE_FETCH_TIMEOUT_MS,
  IMAGE_LONG_EDGE,
  IMAGE_MAX_BYTES,
  IMAGE_MAX_PIXELS,
  IMAGE_MAX_REDIRECTS,
  IMAGE_QUALITY,
  type WebImageQuery,
} from './images.model.js';
import {
  isPrivateAddress,
  keptImagePath,
  linkedImagePath,
  markdownWebImages,
  projectFolderOf,
  withKeptImages,
} from './images.utility.js';

/**
 * Keeps a small copy of each picture from the web that a chat or a file shows, in the project's
 * `images` folder, so a picture is downloaded once, is a fraction of its size, and still shows
 * when the page it came from is gone. One picture is made at a time, by one libvips thread, so
 * keeping pictures never competes with the model for the machine.
 */
@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);

  private queue: Promise<unknown> = Promise.resolve();

  private readonly making = new Map<string, Promise<string>>();

  constructor(private readonly files: FilesService) {
    sharp.concurrency(1);
    sharp.cache(false);
  }

  /**
   * The workspace path of the kept copy of a picture on the web, made the first time it is asked for.
   *
   * @throws BadGatewayException when the picture cannot be fetched or read as one.
   */
  async kept(query: WebImageQuery): Promise<string> {
    const path = keptImagePath(await this.homeFolder(query.folder), query.url);

    if (await this.files.exists(path)) {
      return path;
    }

    const making =
      this.making.get(path) ??
      this.inTurn(() => this.make(query.url, path)).finally(() => this.making.delete(path));

    this.making.set(path, making);

    return making;
  }

  /**
   * Points a Markdown file in a project at kept copies of the pictures from the web it shows. A
   * picture that cannot be kept keeps its address, and a file changed meanwhile is left as it is.
   */
  async keepFileImages(path: string): Promise<void> {
    const folder = projectFolderOf(path);
    const markdown = path.endsWith('.md') && folder ? await this.files.readText(path) : null;

    if (!folder || !markdown) {
      return;
    }

    const linkedPaths: Record<string, string> = {};

    for (const url of markdownWebImages(markdown)) {
      const keptPath = await this.kept({ url, folder }).catch((error: Error) => {
        this.logger.warn(`Kept no copy of ${url} for ${path}: ${error.message}`);

        return null;
      });

      if (keptPath) {
        linkedPaths[url] = linkedImagePath(path, keptPath);
      }
    }

    if (Object.keys(linkedPaths).length > 0 && (await this.files.readText(path)) === markdown) {
      await this.files.writeText(path, withKeptImages(markdown, linkedPaths));
    }
  }

  private async make(url: string, path: string): Promise<string> {
    if (await this.files.exists(path)) {
      return path;
    }

    const original = await this.download(url);
    const shrunk = await sharp(original, { animated: true, limitInputPixels: IMAGE_MAX_PIXELS })
      .autoOrient()
      .resize({
        width: IMAGE_LONG_EDGE,
        height: IMAGE_LONG_EDGE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: IMAGE_QUALITY })
      .toBuffer()
      .catch((error: Error) => {
        throw new BadGatewayException(`Not a picture that can be read: ${error.message}`);
      });

    await this.files.writeBytes(path, shrunk);

    return path;
  }

  /** A picture's bytes, following its redirects, from public addresses only. */
  private async download(url: string): Promise<Buffer> {
    let address = new URL(url);

    for (let redirects = 0; redirects <= IMAGE_MAX_REDIRECTS; redirects += 1) {
      await this.refusePrivate(address);

      const response = await fetch(address, {
        headers: IMAGE_FETCH_HEADERS,
        redirect: 'manual',
        signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS),
      }).catch((error: Error) => {
        throw new BadGatewayException(`The picture could not be fetched: ${error.message}`);
      });
      const location = response.headers.get('location');

      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel();
        address = new URL(location, address);
        continue;
      }

      if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
        await response.body?.cancel();
        throw new BadGatewayException(`The address gave no picture (${response.status})`);
      }

      return this.cappedBody(response);
    }

    throw new BadGatewayException('The picture is behind too many redirects');
  }

  /** A response's body, refused once it weighs more than a picture may. */
  private async cappedBody(response: Response): Promise<Buffer> {
    if (Number(response.headers.get('content-length')) > IMAGE_MAX_BYTES) {
      await response.body?.cancel();
      throw new BadGatewayException('The picture is too large to keep');
    }

    const chunks: Uint8Array[] = [];
    let size = 0;

    for await (const chunk of response.body ?? []) {
      size += chunk.byteLength;

      if (size > IMAGE_MAX_BYTES) {
        throw new BadGatewayException('The picture is too large to keep');
      }

      chunks.push(chunk);
    }

    return Buffer.concat(chunks);
  }

  // A picture's address is written by the assistant from what it reads, so it could name this
  // machine or the tailnet: every hop is checked, not just the first.
  private async refusePrivate(address: URL): Promise<void> {
    if (!['http:', 'https:'].includes(address.protocol)) {
      throw new BadGatewayException('Only a web address is fetched');
    }

    const resolved = await lookup(address.hostname.replace(/^\[|\]$/g, ''), { all: true }).catch(
      () => [],
    );

    if (resolved.length === 0 || resolved.some((entry) => isPrivateAddress(entry.address))) {
      throw new BadGatewayException('That address is not on the public web');
    }
  }

  /** The folder a picture is kept in: a project's that is there, else the workspace's root. */
  private async homeFolder(folder: string): Promise<string> {
    const projectFolder = projectFolderOf(folder);

    if (!projectFolder || projectFolder !== folder) {
      return '';
    }

    return (await this.files.list(projectFolder).catch(() => null)) ? projectFolder : '';
  }

  /** Runs one task after another, so only one picture is fetched and made at a time. */
  private inTurn<Result>(task: () => Promise<Result>): Promise<Result> {
    const run = this.queue.then(task, task);

    this.queue = run.catch(() => undefined);

    return run;
  }
}
