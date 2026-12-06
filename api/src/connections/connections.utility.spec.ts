import { describe, expect, it } from 'vitest';
import { OWN_CLIENT_SERVICES } from './connections.model.js';
import { needsOwnClient } from './connections.utility.js';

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
  });
});
