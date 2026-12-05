import { describe, expect, it } from 'vitest';
import { withLeadIns } from './lead-ins';

describe('withLeadIns', () => {
  it('makes the label a line opens with bold', () => {
    expect(withLeadIns('Iceland: 394,500\nMalta: 588,300')).toBe(
      '**Iceland:** 394,500\n**Malta:** 588,300',
    );
    expect(withLeadIns('Intro.\n\nWhy it matters: the model is missing something.')).toBe(
      'Intro.\n\n**Why it matters:** the model is missing something.',
    );
    expect(withLeadIns('Sources: Riess 2022')).toBe('**Sources:** Riess 2022');
  });

  it('leaves code, list items, long sentences and text already formatted alone', () => {
    const untouched = [
      '```yaml\nName: value\n```',
      '- Name: value',
      'This is a long sentence that happens to have a colon: here.',
      '**Sources:** already bold',
      'See https://example.com for more',
    ];

    untouched.forEach((markdown) => expect(withLeadIns(markdown)).toBe(markdown));
  });
});
