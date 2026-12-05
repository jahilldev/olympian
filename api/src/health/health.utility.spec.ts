import { describe, expect, it } from 'vitest';
import { gpuFromReadings, logProblems, memoryFromMeminfo } from './health.utility.js';

describe('memoryFromMeminfo', () => {
  it('reads total and available memory in bytes', () => {
    const meminfoText =
      'MemTotal:       1024 kB\nMemFree:          10 kB\nMemAvailable:    512 kB\n';

    expect(memoryFromMeminfo(meminfoText)).toEqual({
      totalBytes: 1_048_576,
      availableBytes: 524_288,
    });
  });

  it('has nothing to say where the machine does not report it', () => {
    expect(memoryFromMeminfo('')).toBeNull();
  });
});

describe('logProblems', () => {
  it('puts the newest first, counts a repeat once and passes over lines that continue an entry', () => {
    const logText = [
      '2026-12-05 09:00:00,100 WARNING [api_1] agent.tool_executor: Tool failed',
      '2026-12-05 09:00:01,100 ERROR gateway.run: Model call failed',
      'Traceback (most recent call last):',
      '2026-12-05 09:00:02,100 ERROR gateway.run: Model call failed',
      '2026-12-05 09:00:03,100 INFO gateway.run: Recovered',
    ].join('\n');

    expect(logProblems(logText)).toMatchObject([
      { level: 'error', source: 'gateway.run', message: 'Model call failed', count: 2 },
      { level: 'warning', source: 'agent.tool_executor', message: 'Tool failed', count: 1 },
    ]);
  });

  it('cuts a long message to a line', () => {
    const [problem] = logProblems(`2026-12-05 09:00:00,100 ERROR gateway.run: ${'x'.repeat(2000)}`);

    expect(problem.message.endsWith('…')).toBe(true);
    expect(problem.message.length).toBeLessThan(2000);
  });
});

describe('gpuFromReadings', () => {
  it('reads how busy the card is as a share, and its memory in bytes', () => {
    expect(
      gpuFromReadings({ busyPercent: '42\n', memoryUsed: '1024\n', memoryTotal: '4096\n' }),
    ).toEqual({ busyShare: 0.42, memoryUsedBytes: 1024, memoryTotalBytes: 4096 });
  });

  it('has nothing to say for a card whose driver does not report', () => {
    expect(gpuFromReadings({ busyPercent: '', memoryUsed: '', memoryTotal: '' })).toBeNull();
  });
});
