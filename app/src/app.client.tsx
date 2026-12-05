import { render } from 'preact';
import { useCallback } from 'preact/hooks';
import { Route, Switch, useLocation, useRoute } from 'wouter-preact';
import { Conversation } from './components/Conversation';
import { Files } from './components/Files';
import { JobEditor } from './components/JobEditor';
import { Memory } from './components/Memory';
import { Schedule } from './components/Schedule';
import { Settings } from './components/Settings';
import { Shell } from './components/Shell';
import { Skills } from './components/Skills';
import { useHealth } from './hooks/use-health';
import { useJobs } from './hooks/use-jobs';
import { usePush } from './hooks/use-push';
import { useSessions } from './hooks/use-sessions';
import { useTheme } from './hooks/use-theme';
import './styles.css';

const PAGE_TITLES: Record<string, string> = {
  '/settings': 'Settings',
  '/settings/memory': 'Memory',
  '/settings/skills': 'Skills',
  '/files': 'Files',
};

function App() {
  const [location, navigate] = useLocation();
  const [, chatParams] = useRoute('/chat/:sessionId');
  const [, jobParams] = useRoute('/schedule/:jobId');
  const reachable = useHealth();
  const {
    sessions,
    refresh: refreshSessions,
    remove: removeSession,
    update: updateSession,
    duplicate: duplicateSession,
  } = useSessions();
  const jobs = useJobs();
  const push = usePush();
  const { theme, toggle: toggleTheme } = useTheme();
  const activeSessionId = chatParams?.sessionId ?? null;
  const activeSession = sessions.find((session) => session.id === activeSessionId);
  const editedJob = jobs.jobs?.find((job) => job.id === jobParams?.jobId) ?? null;

  const onCreated = useCallback(
    (sessionId: string) => {
      navigate(`/chat/${sessionId}`, { replace: true });
      void refreshSessions();
    },
    [navigate, refreshSessions],
  );

  const onDeleteSession = (sessionId: string) => {
    void removeSession(sessionId);

    if (sessionId === activeSessionId) {
      navigate('/');
    }
  };

  const title = (): string => {
    if (location.startsWith('/schedule')) {
      return editedJob?.name ?? (location === '/schedule/new' ? 'New task' : 'Schedule');
    }

    if (location in PAGE_TITLES) {
      return PAGE_TITLES[location];
    }

    return activeSession?.title ?? activeSession?.preview ?? 'New chat';
  };

  return (
    <Shell
      title={title()}
      sessions={sessions}
      activeSessionId={activeSessionId}
      reachable={reachable}
      theme={theme}
      onToggleTheme={toggleTheme}
      onUpdateSession={(sessionId, changes) => void updateSession(sessionId, changes)}
      onDuplicateSession={async (sessionId) => {
        const copyId = await duplicateSession(sessionId);

        if (copyId) {
          navigate(`/chat/${copyId}`);
        }
      }}
      onDeleteSession={onDeleteSession}
    >
      <Switch>
        <Route path="/schedule">
          <Schedule
            jobs={jobs.jobs}
            error={jobs.error}
            onPause={jobs.pause}
            onResume={jobs.resume}
            onRunNow={jobs.runNow}
          />
        </Route>
        <Route path="/schedule/new">
          <JobEditor
            job={null}
            error={jobs.error}
            onSave={async (job) => (await jobs.create(job)) && navigate('/schedule')}
            onDelete={() => undefined}
          />
        </Route>
        <Route path="/schedule/:jobId">
          {editedJob && (
            <JobEditor
              key={editedJob.id}
              job={editedJob}
              error={jobs.error}
              onSave={async (job) =>
                (await jobs.update(editedJob.id, job)) && navigate('/schedule')
              }
              onDelete={async () => (await jobs.remove(editedJob.id)) && navigate('/schedule')}
            />
          )}
        </Route>
        <Route path="/files">
          <Files />
        </Route>
        <Route path="/settings/memory">
          <Memory />
        </Route>
        <Route path="/settings/skills">
          <Skills />
        </Route>
        <Route path="/settings">
          <Settings
            reachable={reachable}
            pushState={push.state}
            onEnablePush={push.enable}
            onDisablePush={push.disable}
          />
        </Route>
        <Route>
          <Conversation
            sessionId={activeSessionId}
            onCreated={onCreated}
            onReplied={refreshSessions}
          />
        </Route>
      </Switch>
    </Shell>
  );
}

render(<App />, document.getElementById('app')!);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register('/sw.js');
}
