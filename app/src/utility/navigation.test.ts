import { describe, expect, it } from 'vitest';
import { pageIcon } from './navigation';

describe('pageIcon', () => {
  it('gives a page the icon its part of the menu has', () => {
    expect(pageIcon('/schedule/new', false)).toBe('clock');
    expect(pageIcon('/flows/abc', false)).toBe('flow');
    expect(pageIcon('/settings/model', false)).toBe('settings');
    expect(pageIcon('/files', false)).toBe('folder');
    expect(pageIcon('/project/abc/flows', false)).toBe('folder');
  });

  it('marks a chat as a chat, and one in a project as the project’s', () => {
    expect(pageIcon('/', false)).toBe('chat');
    expect(pageIcon('/chat/abc', false)).toBe('chat');
    expect(pageIcon('/chat/abc', true)).toBe('folder');
  });
});
