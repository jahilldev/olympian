import { describe, expect, it } from 'vitest';
import { finishedHelperCount, finishedHelpersHeading, helpersHeading } from './helpers';

describe("a chat's working helpers", () => {
  it('are named by how many there are', () => {
    expect(helpersHeading(1)).toBe('A helper is working on this');
    expect(helpersHeading(3)).toBe('3 helpers are working on this');
  });
});

describe("a chat's finished helpers", () => {
  it('are counted from the results Hermes added, one when it does not say', () => {
    expect(finishedHelperCount('A background fan-out unit — 3 subagent(s) — has finished')).toBe(3);
    expect(finishedHelperCount('[ASYNC DELEGATION COMPLETE]')).toBe(1);
  });

  it('are named by how many there were', () => {
    expect(finishedHelpersHeading(1)).toBe('A helper finished');
    expect(finishedHelpersHeading(3)).toBe('3 helpers finished');
  });
});
