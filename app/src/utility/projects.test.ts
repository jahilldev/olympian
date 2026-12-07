import { describe, expect, it } from 'vitest';
import type { Project, Session } from '../model';
import {
  chatCount,
  looseSessions,
  newChatAddress,
  openingProjectId,
  projectAddress,
  projectSessions,
  projectTab,
} from './projects';

function session(overrides: Partial<Session> = {}): Session {
  return {
    id: 'api_1',
    title: null,
    preview: null,
    lastActiveAt: null,
    running: false,
    compacting: false,
    pinned: false,
    approvesUnasked: false,
    projectId: null,
    tokens: 0,
    ...overrides,
  };
}

function project(overrides: Partial<Project> = {}): Project {
  return {
    id: 'kitchen-refit',
    name: 'Kitchen refit',
    instructions: '',
    folder: 'projects/kitchen-refit',
    chats: 0,
    approvesUnasked: false,
    pinned: false,
    createdAt: '2026-12-05T10:00:00.000Z',
    ...overrides,
  };
}

describe('project addresses', () => {
  it('puts the chats on the page itself and each other tab below it', () => {
    expect(projectAddress('kitchen-refit')).toBe('/project/kitchen-refit');
    expect(projectAddress('kitchen-refit', 'files')).toBe('/project/kitchen-refit/files');
  });

  it('reads the tab back, and shows the chats for one that does not exist', () => {
    expect(projectTab('notes')).toBe('notes');
    expect(projectTab(undefined)).toBe('chats');
    expect(projectTab('billing')).toBe('chats');
  });

  it('carries the project to the new chat and reads it back', () => {
    expect(newChatAddress('kitchen-refit')).toBe('/?project=kitchen-refit');
    expect(newChatAddress(null)).toBe('/');
    expect(openingProjectId('project=kitchen-refit')).toBe('kitchen-refit');
    expect(openingProjectId('text=hello')).toBeNull();
  });
});

describe('sessions by project', () => {
  const sessions = [session({ id: 'loose' }), session({ id: 'held', projectId: 'kitchen-refit' })];

  it('splits the chats of a project from the rest', () => {
    expect(projectSessions(sessions, 'kitchen-refit').map(({ id }) => id)).toEqual(['held']);
    expect(looseSessions(sessions).map(({ id }) => id)).toEqual(['loose']);
  });
});

describe('chatCount', () => {
  it('counts in words a person would use', () => {
    expect(chatCount(project())).toBe('No chats');
    expect(chatCount(project({ chats: 1 }))).toBe('1 chat');
    expect(chatCount(project({ chats: 4 }))).toBe('4 chats');
  });
});
