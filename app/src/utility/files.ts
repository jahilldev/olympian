import { IMAGE_FILE_TYPES, TEXT_FILE_EXTENSIONS, type PreviewKind } from '../model';

const UNITS = ['B', 'KB', 'MB', 'GB'];

/** 512 → "512 B", 20480 → "20 KB", 1572864 → "1.5 MB". */
export function fileSize(bytes: number): string {
  const unitIndex = Math.min(
    UNITS.length - 1,
    Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)),
  );
  const amount = bytes / 1024 ** unitIndex;

  return `${amount >= 10 || unitIndex === 0 ? Math.round(amount) : amount.toFixed(1)} ${UNITS[unitIndex]}`;
}

export function fileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');

  return dotIndex > 0 ? fileName.slice(dotIndex + 1).toLowerCase() : '';
}

export function parentPath(path: string): string {
  return path.split('/').slice(0, -1).join('/');
}

export function fileName(path: string): string {
  return path.split('/').at(-1) ?? '';
}

/** Each folder on the way to `path`, with the path that opens it. */
export function pathCrumbs(path: string): { name: string; path: string }[] {
  const folderNames = path.split('/').filter(Boolean);

  return folderNames.map((name, index) => ({
    name,
    path: folderNames.slice(0, index + 1).join('/'),
  }));
}

/** How a file can be shown in the app: by its extension, since the server sends every file untyped. */
export function previewKind(name: string): PreviewKind {
  const extension = fileExtension(name);

  if (extension === 'md') {
    return 'markdown';
  }

  if (TEXT_FILE_EXTENSIONS.includes(extension)) {
    return 'text';
  }

  return IMAGE_FILE_TYPES[extension] ? 'image' : 'none';
}

/** What a shared link opens with: the text and files in the address, or null when it carries neither. */
export function sharedOpening(search: string): { text: string; files: string[] } | null {
  const params = new URLSearchParams(search);
  const opening = { text: params.get('text') ?? '', files: params.getAll('file') };

  return opening.text || opening.files.length > 0 ? opening : null;
}

export function isImagePath(path: string): boolean {
  return previewKind(path) === 'image';
}
