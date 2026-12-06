import { describe, expect, it } from 'vitest';
import { approvalChoice } from './approval';

describe('approvalChoice', () => {
  it('denies whatever was ticked', () => {
    expect(approvalChoice(false, true, ['once', 'session', 'deny'])).toBe('deny');
  });

  it('approves this once unless the rest of the chat was ticked', () => {
    expect(approvalChoice(true, false, ['once', 'session', 'deny'])).toBe('once');
    expect(approvalChoice(true, true, ['once', 'session', 'deny'])).toBe('session');
  });

  it('approves this once when Hermes does not offer the rest of the chat', () => {
    expect(approvalChoice(true, true, ['once', 'deny'])).toBe('once');
  });
});
