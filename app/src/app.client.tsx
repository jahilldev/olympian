import { render } from 'preact';
import { useCallback, useMemo } from 'preact/hooks';
import { Route, Switch, useLocation as useAddress, useRoute, useSearch } from 'wouter-preact';
import { Character } from './components/Character';
import { Connections } from './components/Connections';
import { Conversation } from './components/Conversation';
import { Files } from './components/Files';
import { JobEditor } from './components/JobEditor';
import { Memory } from './components/Memory';
import { Models } from './components/Models';
import { Schedule } from './components/Schedule';
import { Settings } from './components/Settings';
import { Shell } from './components/Shell';
import { Skills } from './components/Skills';
import { System } from './components/System';
import { Usage } from './components/Usage';
import { useHealth } from './hooks/use-health';
import { useJobs } from './hooks/use-jobs';
import { useLocation } from './hooks/use-location';
import { useModel } from './hooks/use-model';
import { usePush } from './hooks/use-push';
import { useSessions } from './hooks/use-sessions';
import { useSystem } from './hooks/use-system';
import { useTheme } from './hooks/use-theme';
import { useVoice } from './hooks/use-voice';
import { sharedOpening } from './utility/files';
import { modelSummary, waitingLabel } from './utility/model';
import { systemSummary } from './utility/system';
import './styles.css';

const PAGE_TITLES: Record<string, string> = {
  '/settings': 'Settings',
  '/settings/memory': 'Memory',
  '/settings/skills': 'Skills',
  '/settings/model': 'Model',
  '/settings/usage': 'Usage',
  '/settings/system': 'System',
  '/settings/character': 'Character',
  '/settings/connections': 'Connections',
  '/files': 'Files',
};

function App() {
  const [location, navigate] = useAddress();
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
  const model = useModel();
  const voice = useVoice();
  const whereabouts = useLocation();
  const system = useSystem();
  const search = useSearch();
  // Only the new-chat page takes a share; the Files page has `file` in its address for its own use.
  const opening = useMemo(
    () => (location === '/' ? sharedOpening(search) : null),
    [location, search],
  );
  const onOpeningTaken = useCallback(() => navigate('/', { replace: true }), [navigate]);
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
            onAskRun={() => undefined}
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
              onAskRun={async (run) => {
                const keptPath = await jobs.keepRun(editedJob.id, run.ranAt);

                if (keptPath) {
                  navigate(`/?file=${encodeURIComponent(keptPath)}`);
                }
              }}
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
        <Route path="/settings/model">
          <Models
            overview={model.overview}
            activeModel={model.activeModel}
            onChoose={model.choose}
          />
        </Route>
        <Route path="/settings/system">
          <System />
        </Route>
        <Route path="/settings/character">
          <Character />
        </Route>
        <Route path="/settings/connections">
          <Connections />
        </Route>
        <Route path="/settings/usage">
          <Usage sessions={sessions} />
        </Route>
        <Route path="/settings">
          <Settings
            modelSummary={modelSummary(model.overview, model.activeModel)}
            systemSummary={systemSummary(system)}
            pushState={push.state}
            onEnablePush={push.enable}
            onDisablePush={push.disable}
            location={whereabouts}
            onToggleLocation={() => void whereabouts.toggle()}
          />
        </Route>
        <Route>
          <Conversation
            sessionId={activeSessionId}
            model={model.activeModel}
            waitingLabel={waitingLabel(model.overview, model.activeModel)}
            voice={voice}
            locate={whereabouts.locate}
            opening={opening}
            onOpeningTaken={onOpeningTaken}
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
