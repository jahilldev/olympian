import {
  CODE_LANGUAGES,
  IMAGE_FILE_TYPES,
  TABLE_FILE_DELIMITERS,
  TEXT_FILE_EXTENSIONS,
  type BrowsePlace,
  type BrowseTarget,
  type PreviewKind,
} from '../model';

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

/**
 * Each folder on the way to `path`, with the path that opens it. Given a root, only the folders
 * below it: a project's browser starts at the project's folder, not at the workspace.
 */
export function pathCrumbs(path: string, rootPath = ''): { name: string; path: string }[] {
  const folderNames = path.split('/').filter(Boolean);
  const rootDepth = rootPath.split('/').filter(Boolean).length;

  return folderNames
    .map((name, index) => ({ name, path: folderNames.slice(0, index + 1).join('/') }))
    .slice(rootDepth);
}

/** The address that shows a folder or a file in a file browser; its root folder is the page itself. */
export function browseAddress(place: BrowsePlace, target: BrowseTarget): string {
  if ('file' in target) {
    return `${place.pagePath}?file=${encodeURIComponent(target.file)}`;
  }

  return target.folder === place.rootPath
    ? place.pagePath
    : `${place.pagePath}?path=${encodeURIComponent(target.folder)}`;
}

/** The language a file is coloured as, or null for one shown as plain text. */
export function codeLanguage(name: string): string | null {
  return CODE_LANGUAGES[fileExtension(name)] ?? null;
}

/** "1\n2\n3" for a text of three lines: the numbers beside a file's lines. */
export function lineNumbers(text: string): string {
  const lineCount = text.replace(/\n$/, '').split('\n').length;

  return Array.from({ length: lineCount }, (_, index) => index + 1).join('\n');
}

/**
 * The rows of a table file, each a list of cells. A quoted cell may hold the delimiter, a line
 * break, or a doubled quote that stands for one.
 */
export function tableRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted && character === '"' && text[index + 1] === '"') {
      cell += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (!quoted && character === delimiter) {
      cells.push(cell);
      cell = '';
    } else if (!quoted && character === '\n') {
      rows.push([...cells, cell.replace(/\r$/, '')]);
      cells = [];
      cell = '';
    } else {
      cell += character;
    }
  }

  if (cell || cells.length > 0) {
    rows.push([...cells, cell]);
  }

  return rows;
}

/** What separates the cells of a table file, by its extension. */
export function tableDelimiter(name: string): string {
  return TABLE_FILE_DELIMITERS[fileExtension(name)] ?? ',';
}

/** How a file can be shown in the app: by its extension, since the server sends every file untyped. */
export function previewKind(name: string): PreviewKind {
  const extension = fileExtension(name);

  if (extension === 'md') {
    return 'markdown';
  }

  if (extension in TABLE_FILE_DELIMITERS) {
    return 'table';
  }

  if (TEXT_FILE_EXTENSIONS.includes(extension)) {
    return 'text';
  }

  if (extension === 'pdf') {
    return 'pdf';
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
