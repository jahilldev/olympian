import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Link, useLocation } from 'wouter-preact';
import type { Project, Session, SessionChanges, Theme } from '../../model';
import { pageIcon } from '../../utility/navigation';
import { newChatAddress } from '../../utility/projects';
import { Icon } from '../Icon';
import { ProjectList } from '../ProjectList';
import { SessionList } from '../SessionList';
import { StatusDot } from '../StatusDot';
import { NavLink } from './NavLink';

interface ShellProps {
  title: string;
  /** The project the page belongs to, shown before the title as the way back to it. */
  titleProject: { name: string; href: string } | null;
  /** The chats that are in no project. */
  sessions: Session[];
  /** Why the last change to a chat was refused, if it was. */
  sessionsError: string | null;
  activeSessionId: string | null;
  projects: Project[];
  activeProjectId: string | null;
  onCreateProject: (name: string) => void;
  onToggleProjectPinned: (project: Project) => void;
  reachable: boolean | null;
  /** How many things are waiting to be answered. */
  waitingCount: number;
  theme: Theme;
  onToggleTheme: () => void;
  onUpdateSession: (sessionId: string, changes: SessionChanges) => void;
  onDuplicateSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  children: ComponentChildren;
}

export function Shell(props: ShellProps) {
  const { title, sessions, activeSessionId, reachable, theme, onDeleteSession, children } = props;
  const [menuOpen, setMenuOpen] = useState(false);
  const [namingProject, setNamingProject] = useState(false);
  const newChatHref = newChatAddress(props.activeProjectId);
  const [location] = useLocation();

  useEffect(() => setMenuOpen(false), [location]);

  return (
    <div class="flex h-full">
      {menuOpen && (
        <button
          type="button"
          class="fixed inset-0 z-20 bg-black/50 md:hidden"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        class={`pt-safe pb-safe fixed inset-y-0 left-0 z-30 flex w-[19rem] max-w-[85vw] flex-col border-r border-line bg-surface transition-transform duration-200 md:static md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div class="flex items-center gap-2.5 px-4 py-4">
          <img src="/icons/icon.svg" alt="" class="size-8" />
          <span class="font-display text-xl tracking-tight">Olympian</span>
          <span class="ml-auto">
            <StatusDot reachable={reachable} />
          </span>
        </div>
        <nav class="flex flex-col gap-0.5 px-2">
          <NavLink href="/" icon="plus" label="New chat" active={false} />
          <NavLink
            href="/inbox"
            icon="bell"
            label="Waiting on you"
            active={location === '/inbox'}
            count={props.waitingCount}
          />
          <NavLink
            href="/schedule"
            icon="clock"
            label="Schedule"
            active={location.startsWith('/schedule')}
          />
          <NavLink href="/flows" icon="flow" label="Flows" active={location.startsWith('/flows')} />
          <NavLink href="/files" icon="folder" label="Files" active={location === '/files'} />
        </nav>
        <div class="min-h-0 flex-1 overflow-y-auto px-2">
          <ProjectList
            projects={props.projects}
            activeProjectId={props.activeProjectId}
            naming={namingProject}
            onTogglePinned={props.onToggleProjectPinned}
            onStartNaming={() => setNamingProject(true)}
            onName={(name) => {
              setNamingProject(false);

              if (name) {
                props.onCreateProject(name);
              }
            }}
          />
          <h2 class="px-3 pt-5 pb-1.5 text-xs font-medium tracking-wide text-muted uppercase">
            Chats
          </h2>
          {props.sessionsError && (
            <p class="px-3 pb-1.5 text-sm text-danger" role="alert">
              {props.sessionsError}
            </p>
          )}
          <SessionList
            sessions={sessions}
            projects={props.projects}
            activeSessionId={activeSessionId}
            onUpdate={props.onUpdateSession}
            onDuplicate={props.onDuplicateSession}
            onDelete={onDeleteSession}
          />
        </div>
        <nav class="border-t border-line p-2">
          <NavLink
            href="/settings"
            icon="settings"
            label="Settings"
            active={location.startsWith('/settings')}
          />
        </nav>
      </aside>
      <main class="pt-safe flex min-w-0 flex-1 flex-col">
        <header class="flex h-14 shrink-0 items-center gap-1 border-b border-line px-2 md:px-4">
          <button
            type="button"
            class="focus-ring relative rounded-lg p-2 text-muted hover:text-ink md:hidden"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" />
            {props.waitingCount > 0 && (
              <span class="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent" />
            )}
          </button>
          <div class="flex min-w-0 flex-1 items-center gap-1 px-1 text-[15px]">
            <Icon
              name={pageIcon(location, props.titleProject !== null)}
              class="mr-1 size-4 shrink-0 text-accent"
            />
            {props.titleProject && (
              <>
                <Link
                  href={props.titleProject.href}
                  class="focus-ring max-w-[40%] shrink-0 truncate rounded-md text-muted hover:text-ink"
                >
                  {props.titleProject.name}
                </Link>
                <Icon name="chevron" class="size-3.5 shrink-0 text-muted" />
              </>
            )}
            <h1 class="min-w-0 truncate font-medium">{title}</h1>
          </div>
          <button
            type="button"
            class="focus-ring rounded-lg p-2 text-muted hover:text-ink"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={props.onToggleTheme}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <Link
            href={newChatHref}
            class="focus-ring rounded-lg p-2 text-muted hover:text-ink md:hidden"
            aria-label="New chat"
          >
            <Icon name="plus" />
          </Link>
        </header>
        {reachable === false && (
          <p class="border-b border-line bg-raised px-4 py-2 text-center text-xs text-danger">
            The assistant is offline. Messages will not send until it is back.
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
