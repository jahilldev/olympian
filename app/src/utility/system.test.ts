import { describe, expect, it } from 'vitest';
import type { System } from '../model';
import {
  gigabytes,
  gpuMemoryShare,
  memoryShare,
  percent,
  plotPaths,
  plotPoints,
  sharesOfPeak,
  speedReadout,
  systemSummary,
  sharedWaitingLine,
  stalledLine,
  waitingLine,
} from './system';

function system(overrides: Partial<System>): System {
  return {
    memory: { totalBytes: 32 * 1024 ** 3, availableBytes: 16 * 1024 ** 3 },
    gpu: null,
    speed: null,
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

describe('plotPoints', () => {
  it('puts the newest sample at the right edge and older ones a fixed step to its left', () => {
    const plot = { width: 100, height: 50, capacity: 5 };

    expect(plotPoints([0, 1], plot)).toEqual([
      { x: 75, y: 50 },
      { x: 100, y: 0 },
    ]);
    expect(plotPoints([0.5, 0.5, 0.5, 0.5, 2], plot).map((point) => point.x)).toEqual([
      0, 25, 50, 75, 100,
    ]);
    expect(plotPoints([2], plot)[0].y).toBe(0);
  });
});

describe('plotPaths', () => {
  it('draws the line through the points and closes the fill down to the baseline', () => {
    const paths = plotPaths(
      [
        { x: 75, y: 50 },
        { x: 100, y: 0 },
      ],
      50,
    );

    expect(paths.line).toBe('M75.0 50.0 L100.0 0.0');
    expect(paths.area).toBe('M75.0 50.0 L100.0 0.0 L100.0 50 L75.0 50 Z');
    expect(plotPaths([], 50)).toEqual({ line: '', area: '' });
  });
});

describe('gpuMemoryShare and percent', () => {
  it('read a card as a share of its memory, and a share as a whole percentage', () => {
    expect(gpuMemoryShare({ busyShare: 0, memoryUsedBytes: 24, memoryTotalBytes: 96 })).toBe(0.25);
    expect(percent(0.4239)).toBe('42%');
  });
});

describe('speedReadout', () => {
  const speed = {
    generating: false,
    liveTokensPerSecond: 0,
    lastTokensPerSecond: 51.3,
    lastContextTokens: 0,
    lastSecondsToFirstToken: 1.2,
  };

  it('says how fast the model is writing, that it is still reading, or how the last reply went', () => {
    expect(speedReadout({ ...speed, generating: true, liveTokensPerSecond: 48.2 })).toBe(
      'Writing at 48 tokens/s',
    );
    expect(speedReadout({ ...speed, generating: true })).toBe('Reading the prompt');
    expect(speedReadout(speed)).toBe('Last reply 51 tokens/s');
    expect(speedReadout({ ...speed, lastTokensPerSecond: 0 })).toBe('Nothing written yet');
  });
});

describe('sharesOfPeak', () => {
  it('scales rates to the fastest, and stays flat when nothing was written', () => {
    expect(sharesOfPeak([0, 25, 50])).toEqual([0, 0.5, 1]);
    expect(sharesOfPeak([0, 0])).toEqual([0, 0]);
  });
});

describe('waitingLine', () => {
  const speed = {
    generating: true,
    liveTokensPerSecond: 47.3,
    lastTokensPerSecond: 55,
    lastContextTokens: 0,
    lastSecondsToFirstToken: 1,
  };

  it('says the model is thinking, and how fast, while it writes what has not arrived', () => {
    expect(waitingLine(speed, 'Working')).toBe('Thinking · 47 tokens/s');
  });

  it('says it is reading before the first word, and falls back when the model is idle', () => {
    expect(waitingLine({ ...speed, liveTokensPerSecond: 0 }, 'Working')).toBe(
      'Reading the conversation',
    );
    expect(waitingLine({ ...speed, generating: false }, 'Working')).toBe('Working');
    expect(waitingLine(undefined, 'Loading the model')).toBe('Loading the model');
  });
});

describe('sharedWaitingLine', () => {
  it('leaves the line alone when no other chat is being answered', () => {
    expect(sharedWaitingLine('Working', 0)).toBe('Working');
  });

  it('says the model is shared, and with how many', () => {
    expect(sharedWaitingLine('Working', 1)).toBe('Working · sharing the model with another chat');
    expect(sharedWaitingLine('Working', 2)).toBe('Working · sharing the model with 2 other chats');
  });
});

describe('stalledLine', () => {
  it('says the next step is being written, and how fast, while the model writes it', () => {
    expect(
      stalledLine({
        generating: true,
        liveTokensPerSecond: 47.3,
        lastTokensPerSecond: 55,
        lastContextTokens: 0,
        lastSecondsToFirstToken: 1,
      }),
    ).toBe('Writing the next step · 47 tokens/s');
  });

  it('says only that it is working when the model reports nothing', () => {
    expect(stalledLine(undefined)).toBe('Working on the next step');
  });
});
