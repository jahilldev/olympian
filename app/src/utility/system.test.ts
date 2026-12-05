import { describe, expect, it } from 'vitest';
import type { System } from '../model';
import { gigabytes, memoryShare, systemSummary } from './system';

function system(overrides: Partial<System>): System {
  return {
    memory: { totalBytes: 32 * 1024 ** 3, availableBytes: 16 * 1024 ** 3 },
    services: [
      { name: 'Assistant', running: true, detail: null },
      { name: 'Model server', running: true, detail: null },
    ],
    problems: [],
    ...overrides,
  };
}

describe('memoryShare', () => {
  it('is the part of memory in use', () => {
    expect(memoryShare({ totalBytes: 100, availableBytes: 25 })).toBe(0.75);
  });
});

describe('gigabytes', () => {
  it('keeps a decimal only for small amounts', () => {
    expect(gigabytes(32 * 1024 ** 3)).toBe('32 GB');
    expect(gigabytes(7.4 * 1024 ** 3)).toBe('7.4 GB');
  });
});

describe('systemSummary', () => {
  it('waits for the first answer', () => {
    expect(systemSummary(null)).toBe('Checking');
  });

  it('names a service that is down before anything else', () => {
    const down = system({
      memory: { totalBytes: 100, availableBytes: 1 },
      services: [{ name: 'Model server', running: false, detail: null }],
    });

    expect(systemSummary(down)).toBe('Model server is not answering');
  });

  it('warns when memory is nearly full', () => {
    expect(systemSummary(system({ memory: { totalBytes: 100, availableBytes: 5 } }))).toBe(
      'Memory is nearly full',
    );
  });

  it('says so when all is well, with or without a memory reading', () => {
    expect(systemSummary(system({}))).toBe('Everything is running');
    expect(systemSummary(system({ memory: null }))).toBe('Everything is running');
  });
});
