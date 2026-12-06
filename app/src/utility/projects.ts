import { PROJECT_TABS, type Project, type ProjectTab, type Session } from '../model';

/** The address of a project's page; its chats are the page itself. */
export function projectAddress(projectId: string, tab: ProjectTab = 'chats'): string {
  const pagePath = `/project/${encodeURIComponent(projectId)}`;

  return tab === 'chats' ? pagePath : `${pagePath}/${tab}`;
}

/** The tab an address names, or the chats when it names none that exists. */
export function projectTab(tabName: string | undefined): ProjectTab {
  return PROJECT_TABS.find(({ tab }) => tab === tabName)?.tab ?? 'chats';
}

/** The address that opens a new chat, in a project when one is given. */
export function newChatAddress(projectId: string | null): string {
  return projectId ? `/?project=${encodeURIComponent(projectId)}` : '/';
}

/** The project a new-chat address names, or null for an ordinary chat. */
export function openingProjectId(search: string): string | null {
  return new URLSearchParams(search).get('project');
}

export function projectSessions(sessions: Session[], projectId: string): Session[] {
  return sessions.filter((session) => session.projectId === projectId);
}

/** The chats that belong to no project, which is what the sidebar lists under Chats. */
export function looseSessions(sessions: Session[]): Session[] {
  return sessions.filter((session) => session.projectId === null);
}

/** "No chats", "1 chat", "4 chats". */
export function chatCount(project: Project): string {
  if (project.chats === 0) {
    return 'No chats';
  }

  return project.chats === 1 ? '1 chat' : `${project.chats} chats`;
}
