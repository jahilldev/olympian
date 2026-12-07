import { describe, expect, it } from 'vitest';
import type { Connection, ConnectionSuggestion } from '../model';
import {
  accountConnectionName,
  accountLabel,
  connectionServices,
  shownSuggestions,
  suggestionNeeds,
  usedInToggled,
  usedSomewhere,
} from './connections';

function connection(overrides: Partial<Connection>): Connection {
  return {
    name: 'gmail',
    url: 'https://mail.example/mcp',
    account: null,
    usedIn: { everywhere: false, general: false, projectIds: [] },
    readsUnasked: false,
    secured: false,
    askFirst: true,
    enabled: true,
    signIn: true,
    clientSetup: null,
    ...overrides,
  };
}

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
          client: { redirectUri: 'http://r', singleAccount: [], severalAccounts: [] },
        }),
      ),
    ).toBe('Sign in, after a one-time setup');
  });
});

describe('connectionServices', () => {
  it('puts every connection at one address under one service, named for its first', () => {
    const services = connectionServices([
      connection({}),
      connection({ name: 'notes', url: 'https://notes.example/mcp' }),
      connection({ name: 'gmail-business', account: 'Business' }),
    ]);

    expect(services.map((service) => [service.name, service.accounts.length])).toEqual([
      ['gmail', 2],
      ['notes', 1],
    ]);
  });
});

describe('accountLabel', () => {
  it('is the name the person gave, else where the account stands', () => {
    expect(accountLabel(connection({ account: 'Business' }), 1)).toBe('Business');
    expect(accountLabel(connection({}), 1)).toBe('Account 2');
  });
});

describe('accountConnectionName', () => {
  it('joins the service and the account in the letters a name may have', () => {
    expect(accountConnectionName('gmail', ' Hill Ltd. ', ['gmail'])).toBe('gmail-hill-ltd');
    expect(accountConnectionName('gmail', '!!', [])).toBe('gmail-account');
  });

  it('adds a number when the name is taken, and stays within the length a name may have', () => {
    expect(accountConnectionName('gmail', 'Work', ['gmail-work', 'gmail-work-2'])).toBe(
      'gmail-work-3',
    );
    expect(accountConnectionName('google-calendar', 'A very long account name', []).length).toBe(
      28,
    );
  });
});

describe('usedInToggled', () => {
  const usedIn = { everywhere: false, general: false, projectIds: ['a'] };

  it('switches chats outside a project, or one project', () => {
    expect(usedInToggled(usedIn, null)).toEqual({
      everywhere: false,
      general: true,
      projectIds: ['a'],
    });
    expect(usedInToggled(usedIn, 'a')).toEqual({
      everywhere: false,
      general: false,
      projectIds: [],
    });
    expect(usedInToggled(usedIn, 'b')).toEqual({
      everywhere: false,
      general: false,
      projectIds: ['a', 'b'],
    });
  });
});

describe('usedSomewhere', () => {
  it('does not count a project that no longer exists', () => {
    expect(usedSomewhere({ everywhere: false, general: false, projectIds: ['gone'] }, ['a'])).toBe(
      false,
    );
    expect(usedSomewhere({ everywhere: false, general: false, projectIds: ['a'] }, ['a'])).toBe(
      true,
    );
    expect(usedSomewhere({ everywhere: false, general: true, projectIds: [] }, [])).toBe(true);
    expect(usedSomewhere({ everywhere: true, general: false, projectIds: [] }, [])).toBe(true);
  });
});
