import { ENTRY_SEPARATOR, type MemoryStore } from './memory.model.js';

export function memoryEntries(fileText: string): string[] {
  return fileText
    .split(ENTRY_SEPARATOR)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function memoryFileText(entries: string[]): string {
  return entries.join(ENTRY_SEPARATOR);
}

export function memoryStore(fileText: string, limit: number): MemoryStore {
  const entries = memoryEntries(fileText);

  return { entries, used: memoryFileText(entries).length, limit };
}
