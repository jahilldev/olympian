import { linkedTarget } from './files';

/** Where a picture in Markdown comes from, as the app fetches it. */
export type PictureSource = { kind: 'web'; url: string } | { kind: 'file'; path: string };

/**
 * Where a picture in Markdown comes from: the web, or a workspace file named from the document
 * it is in. Null for one the page shows as it is (data, or an address on this app).
 */
export function pictureSource(src: string, documentPath: string | null): PictureSource | null {
  if (/^https?:\/\//i.test(src)) {
    return { kind: 'web', url: src };
  }

  if (!documentPath || /^(?:[a-z]+:|\/)/i.test(src)) {
    return null;
  }

  const target = linkedTarget(documentPath, src);

  return target && 'file' in target ? { kind: 'file', path: target.file } : null;
}

/** The project folder a workspace path is inside, where its pictures are kept; '' for none. */
export function pictureFolder(path: string): string {
  return /^projects\/[^/]+(?=\/|$)/.exec(path)?.[0] ?? '';
}
