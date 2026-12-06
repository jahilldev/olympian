import { describe, expect, it } from 'vitest';
import type { ConnectionSuggestion } from '../model';
import { shownSuggestions, suggestionNeeds } from './connections';

function suggestion(overrides: Partial<ConnectionSuggestion>): ConnectionSuggestion {
  return {
    name: 'docs',
    description: 'Library docs.',
    url: 'https://docs.example/mcp',
    tokenHint: null,
    signIn: false,
    client: null,
    ...overrides,
  };
}

describe('shownSuggestions', () => {
  const suggestions = [
    suggestion({ name: 'github', description: 'Repositories and issues.' }),
    suggestion({ name: 'docs' }),
    suggestion({ name: 'notion', description: 'Pages and databases.' }),
  ];

  it('shows the first few until something is typed', () => {
    expect(shownSuggestions(suggestions, ' ', 2).map(({ name }) => name)).toEqual([
      'github',
      'docs',
    ]);
  });

  it('then shows every one whose name or description has it', () => {
    expect(shownSuggestions(suggestions, 'Data', 1).map(({ name }) => name)).toEqual(['notion']);
    expect(shownSuggestions(suggestions, 'o', 1)).toHaveLength(3);
    expect(shownSuggestions(suggestions, 'zzz', 1)).toEqual([]);
  });
});

describe('suggestionNeeds', () => {
  it('says what connecting takes', () => {
    expect(suggestionNeeds(suggestion({}))).toBeNull();
    expect(suggestionNeeds(suggestion({ tokenHint: 'From settings' }))).toBe('Needs a token');
    expect(suggestionNeeds(suggestion({ signIn: true }))).toBe('Sign in');
    expect(
      suggestionNeeds(
        suggestion({
          signIn: true,
          client: { setupUrl: 'https://setup', redirectUri: 'http://r' },
        }),
      ),
    ).toBe('Sign in, after a one-time setup');
  });
});
