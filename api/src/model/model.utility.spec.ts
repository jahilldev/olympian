import { describe, expect, it } from 'vitest';
import type { CloudModel } from './model.model.js';
import { matchingCloudModels, replyCost, withOpenRouterKey } from './model.utility.js';

function cloudModel(id: string, name: string): CloudModel {
  return { id, name, contextTokens: 200_000, inputPrice: 3, outputPrice: 15 };
}

describe('matchingCloudModels', () => {
  const catalogue = [
    cloudModel('anthropic/claude-sonnet-4.5', 'Anthropic: Claude Sonnet 4.5'),
    cloudModel('openai/gpt-5', 'OpenAI: GPT-5'),
  ];

  it('wants every word, in the name or the id, whatever the case', () => {
    expect(matchingCloudModels(catalogue, 'Claude sonnet').map((model) => model.id)).toEqual([
      'anthropic/claude-sonnet-4.5',
    ]);
    expect(matchingCloudModels(catalogue, 'claude gpt')).toEqual([]);
  });

  it('gives the catalogue as it comes when nothing is asked for', () => {
    expect(matchingCloudModels(catalogue, ' ')).toEqual(catalogue);
  });
});

describe('withOpenRouterKey', () => {
  const envText = 'API_SERVER_KEY=abc\nOPENROUTER_API_KEY=old\nTAVILY_API_KEY=\n';

  it('replaces the key and leaves every other line', () => {
    expect(withOpenRouterKey(envText, 'new')).toBe(
      'API_SERVER_KEY=abc\nTAVILY_API_KEY=\nOPENROUTER_API_KEY=new\n',
    );
  });

  it('takes the key out when there is none', () => {
    expect(withOpenRouterKey(envText, null)).toBe('API_SERVER_KEY=abc\nTAVILY_API_KEY=\n');
  });

  it('adds the key to a file that ends without a new line', () => {
    expect(withOpenRouterKey('A=1', 'new')).toBe('A=1\nOPENROUTER_API_KEY=new\n');
  });
});

describe('replyCost', () => {
  it('prices what was read and what was written at the list prices for a million', () => {
    expect(
      replyCost(cloudModel('a/b', 'B'), { inputTokens: 100_000, outputTokens: 2_000 }),
    ).toBeCloseTo(0.33);
  });
});
