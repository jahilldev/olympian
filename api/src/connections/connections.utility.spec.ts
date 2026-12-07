import { describe, expect, it } from 'vitest';
import { OWN_CLIENT_SERVICES, type StoredConnection } from './connections.model.js';
import {
  mayUse,
  clientSetup,
  needsOwnClient,
  refusalMessage,
  sharedClient,
  toolConnection,
  withProtocols,
} from './connections.utility.js';

function stored(overrides: Partial<StoredConnection>): StoredConnection {
  return {
    name: 'gmail',
    url: 'https://gmailmcp.googleapis.com/mcp/v1',
    askFirst: true,
    enabled: true,
    signIn: true,
    account: null,
    usedIn: { everywhere: false, general: false, projectIds: [] },
    readsUnasked: false,
    ...overrides,
  };
}

describe('needsOwnClient', () => {
  it('knows a service that takes a registered client, with or without a closing slash', () => {
    expect(needsOwnClient('https://gmailmcp.googleapis.com/mcp/v1', OWN_CLIENT_SERVICES)).toBe(
      true,
    );
    expect(needsOwnClient('https://gmailmcp.googleapis.com/mcp/v1/', OWN_CLIENT_SERVICES)).toBe(
      true,
    );
  });

  it('lets any other service say what it needs itself', () => {
    expect(needsOwnClient('https://mcp.notion.com/mcp', OWN_CLIENT_SERVICES)).toBe(false);
    expect(clientSetup('https://mcp.notion.com/mcp', OWN_CLIENT_SERVICES)).toBeNull();
    const gmailSetup = clientSetup('https://gmailmcp.googleapis.com/mcp/v1', OWN_CLIENT_SERVICES);

    expect(gmailSetup?.singleAccount[0].url).toContain('console.cloud.google.com');
    expect(gmailSetup?.severalAccounts.map((step) => step.copy).join('\n')).toContain(
      'gmail.readonly',
    );
  });
});

describe('sharedClient', () => {
  const client = { id: 'id', secret: 'secret' };

  it('is the client another account of the service signed in with', () => {
    expect(sharedClient(stored({}).url, [stored({ client })])).toEqual(client);
  });

  it('is nothing for a service no account was connected to with one', () => {
    expect(sharedClient('https://mcp.notion.com/mcp', [stored({ client })])).toBeUndefined();
    expect(sharedClient(stored({}).url, [stored({})])).toBeUndefined();
  });
});

describe('toolConnection', () => {
  const connections = [stored({}), stored({ name: 'gmail-work' }), stored({ name: 'notes' })];

  it('finds the connection behind a tool, as Hermes spells its name', () => {
    expect(toolConnection('mcp__gmail__search_threads', connections)?.name).toBe('gmail');
    expect(toolConnection('mcp__gmail_work__search_threads', connections)?.name).toBe('gmail-work');
  });

  it("finds none for a tool of the assistant's own", () => {
    expect(toolConnection('terminal', connections)).toBeUndefined();
    expect(toolConnection('mcp__gmail_other__search', connections)).toBeUndefined();
  });
});

describe('mayUse', () => {
  it('is decided by the project for a chat in one, and by itself for a chat in none', () => {
    expect(mayUse({ everywhere: false, general: true, projectIds: [] }, null)).toBe(true);
    expect(mayUse({ everywhere: false, general: true, projectIds: [] }, 'work')).toBe(false);
    expect(mayUse({ everywhere: false, general: false, projectIds: ['work'] }, 'work')).toBe(true);
    expect(mayUse({ everywhere: false, general: false, projectIds: ['work'] }, null)).toBe(false);
  });
});

describe('mayUse everywhere', () => {
  it('holds in any project, and in none', () => {
    const usedIn = { everywhere: true, general: false, projectIds: [] };

    expect(mayUse(usedIn, 'made-later')).toBe(true);
    expect(mayUse(usedIn, null)).toBe(true);
  });
});

describe('refusalMessage', () => {
  it('names the accounts that may be used instead', () => {
    expect(refusalMessage('gmail-work', ['gmail'])).toMatch(
      /"gmail-work" is not allowed.*Use "gmail" here/,
    );
  });

  it('sends the person to the settings when no account may be used', () => {
    expect(refusalMessage('gmail-work', [])).toMatch(/Tell the person/);
  });
});

describe('withProtocols', () => {
  it('marks the connections at an address that needs the newer protocol, and no other', () => {
    const connections = withProtocols(
      [stored({}), stored({ name: 'notes', url: 'https://notes.example/mcp' })],
      [stored({}).url],
    );

    expect(connections.map((connection) => connection.protocol)).toEqual(['stateless', undefined]);
  });
});
