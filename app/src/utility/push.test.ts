import { describe, expect, it } from 'vitest';
import { keyBytes, pushState } from './push';

const facts = {
  supported: true,
  publicKey: 'key',
  permission: 'default' as NotificationPermission,
  subscribed: false,
};

describe('pushState', () => {
  it('chooses the first thing that stands in the way, else on or off', () => {
    expect(pushState({ ...facts, supported: false })).toBe('unsupported');
    expect(pushState({ ...facts, publicKey: null })).toBe('unavailable');
    expect(pushState({ ...facts, permission: 'denied' })).toBe('blocked');
    expect(pushState(facts)).toBe('off');
    expect(pushState({ ...facts, subscribed: true })).toBe('on');
  });
});

describe('keyBytes', () => {
  it('decodes a base64url key without padding', () => {
    expect([...keyBytes('_-8')]).toEqual([255, 239]);
  });
});
