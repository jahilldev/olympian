import { describe, expect, it } from 'vitest';
import { spokenText } from './speech';

describe('spokenText', () => {
  it('keeps the words and drops what cannot be said', () => {
    const reply = [
      '## Forecast',
      '**Rain** until noon, see [the Met Office](https://example.com/leeds).',
      '```sh',
      'curl wttr.in',
      '```',
    ].join('\n');

    expect(spokenText(reply)).toBe('Forecast Rain until noon, see the Met Office.');
  });
});
