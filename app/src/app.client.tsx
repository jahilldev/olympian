import { Activity } from './components/Activity';
import { render } from 'preact';
import { useCallback, useMemo } from 'preact/hooks';
import { Route, Switch, useLocation as useAddress, useRoute, useSearch } from 'wouter-preact';
import { Character } from './components/Character';
import { Connections } from './components/Connections';
import { scheduleAddress } from './utility/schedule';
import { Conversation } from './components/Conversation';
import { Files } from './components/Files';
import { FlowEditor } from './components/FlowEditor';
import { Flows } from './components/Flows';
import { Inbox } from './components/Inbox';
import { JobEditor } from './components/JobEditor';
import { Memory } from './components/Memory';
import { Models } from './components/Models';
import { Project } from './components/Project';
import { Schedule } from './components/Schedule';
import { Settings } from './components/Settings';
import { Shell } from './components/Shell';
import { Skills } from './components/Skills';
import { System } from './components/System';
import { Usage } from './components/Usage';
import { WatchEditor } from './components/WatchEditor';
import { useFlows } from './hooks/use-flows';
import { useInbox } from './hooks/use-inbox';
import { useHealth } from './hooks/use-health';
import { useJobs } from './hooks/use-jobs';
import { useLocation } from './hooks/use-location';
import { useModel } from './hooks/use-model';
import { useProjects } from './hooks/use-projects';
import { usePush } from './hooks/use-push';
import { useSessions } from './hooks/use-sessions';
import { useSystem } from './hooks/use-system';
import { useTheme } from './hooks/use-theme';
import { useVoice } from './hooks/use-voice';
import { sharedOpening } from './utility/files';
import { flowAddress, withoutFlowRuns } from './utility/flows';
import { proposingProject, waitingCount } from './utility/inbox';
import { modelSummary, waitingLabel } from './utility/model';
import {
  looseSessions,
  newChatAddress,
  chatStartingMode,
  openingProjectId,
  projectAddress,
  projectTab,
} from './utility/projects';
import { otherChatsRunning } from './utility/sessions';
import { systemSummary } from './utility/system';
import { SCHEDULE_PAGE_TITLES, type ModelChoice, type SessionChanges } from './model';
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
  '/settings/activity': 'Activity',
  '/files': 'Files',
  '/inbox': 'Waiting on you',
  '/flows': 'Flows',
  '/flows/new': 'New flow',
};

function App() {
  const [location, navigate] = useAddress();
  const [, chatParams] = useRoute('/chat/:sessionId');
  const [, jobParams] = useRoute('/schedule/:jobId');
  const [, flowParams] = useRoute('/flows/:flowId');
  const [, projectParams] = useRoute('/project/:projectId/:tab?');
  const reachable = useHealth();
  const {
    sessions: allSessions,
    error: sessionsError,
    refresh: refreshSessions,
    remove: removeSession,
    update: updateSession,
    duplicate: duplicateSession,
  } = useSessions();
  const jobs = useJobs();
  const flows = useFlows();
  const inbox = useInbox();
  const sessions = useMemo(
    () => withoutFlowRuns(allSessions, flows.flows ?? []),
    [allSessions, flows.flows],
  );
  const { projects, create: createProject, togglePinned: toggleProjectPinned } = useProjects();
  const push = usePush();
  const model = useModel();
  const modelChoice: ModelChoice = {
    overview: model.overview,
    activeModel: model.activeModel,
    onChoose: model.choose,
  };
  const voice = useVoice();
  const whereabouts = useLocation();
  const system = useSystem();
  const search = useSearch();
  // Only the new-chat page takes a share; the Files page has `file` in its address for its own use.
  const opening = useMemo(
    () => (location === '/' ? sharedOpening(search) : null),
    [location, search],
  );
  const openingProject =
    projects.find((project) => location === '/' && project.id === openingProjectId(search)) ?? null;
  const onOpeningTaken = useCallback(
    () => navigate(newChatAddress(openingProject?.id ?? null), { replace: true }),
    [navigate, openingProject?.id],
  );
  const { theme, toggle: toggleTheme } = useTheme();
  const activeSessionId = chatParams?.sessionId ?? null;
  const activeSession = allSessions.find((session) => session.id === activeSessionId);
  const watchedJob =
    jobs.jobs?.find((job) => activeSessionId !== null && job.runSessionId === activeSessionId) ??
    null;
  const editedFlow = flows.flows?.find((flow) => flow.id === flowParams?.flowId) ?? null;
  const editedJob = jobs.jobs?.find((job) => job.id === jobParams?.jobId) ?? null;
  const shownProject = projects.find((project) => project.id === projectParams?.projectId) ?? null;
  const sessionProject =
    projects.find((project) => project.id === activeSession?.projectId) ?? null;
  const titleProject = sessionProject ?? openingProject;
  const activeProject = shownProject ?? sessionProject ?? openingProject;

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

  const onUpdateSession = (sessionId: string, changes: SessionChanges) =>
    void updateSession(sessionId, changes);

  const onApprovesUnasked = useCallback(
    (sessionId: string, approvesUnasked: boolean) =>
      void updateSession(sessionId, { approvesUnasked }),
    [updateSession],
  );

  const onDuplicateSession = async (sessionId: string) => {
    const copyId = await duplicateSession(sessionId);

    if (copyId) {
      navigate(`/chat/${copyId}`);
    }
  };

  const title = (): string => {
    if (location.startsWith('/schedule')) {
      return editedJob?.name ?? SCHEDULE_PAGE_TITLES[location] ?? 'Schedule';
    }

    if (projectParams) {
      return shownProject?.name ?? 'Project';
    }

    if (editedFlow) {
      return editedFlow.name;
    }

    if (location in PAGE_TITLES) {
      return PAGE_TITLES[location];
    }

    return watchedJob?.name ?? activeSession?.title ?? activeSession?.preview ?? 'New chat';
  };

  return (
    <Shell
      title={title()}
      titleProject={
        titleProject && { name: titleProject.name, href: projectAddress(titleProject.id) }
      }
      sessions={looseSessions(sessions)}
      sessionsError={sessionsError}
      activeSessionId={activeSessionId}
      projects={projects}
      activeProjectId={activeProject?.id ?? null}
      onToggleProjectPinned={(project) => void toggleProjectPinned(project)}
      onCreateProject={async (name) => {
        const projectId = await createProject(name);

        if (projectId) {
          navigate(projectAddress(projectId, 'instructions'));
        }
      }}
      reachable={reachable}
      waitingCount={waitingCount(inbox.items)}
      theme={theme}
      onToggleTheme={toggleTheme}
      onUpdateSession={onUpdateSession}
      onDuplicateSession={onDuplicateSession}
      onDeleteSession={onDeleteSession}
    >
      <Switch>
        <Route path="/schedule">
          <div class="min-h-0 flex-1 overflow-y-auto px-4">
            <div class="mx-auto max-w-2xl py-6">
              <Schedule
                jobs={jobs.jobs}
                projects={projects}
                projectId={null}
                error={jobs.error}
                onPause={jobs.pause}
                onResume={jobs.resume}
                onRunNow={jobs.runNow}
              />
            </div>
          </div>
        </Route>
        <Route path="/schedule/watch">
          <WatchEditor
            overview={model.overview}
            projects={projects}
            projectId={openingProjectId(search)}
            error={jobs.error}
            onSave={async (watch) =>
              (await jobs.createWatch(watch)) && navigate(scheduleAddress(watch.projectId))
            }
          />
        </Route>
        <Route path="/schedule/new">
          <JobEditor
            job={null}
            overview={model.overview}
            projects={projects}
            projectId={openingProjectId(search)}
            error={jobs.error}
            onSave={async (job) =>
              (await jobs.create(job)) && navigate(scheduleAddress(job.projectId))
            }
            onDelete={() => undefined}
            onAskRun={() => undefined}
          />
        </Route>
        <Route path="/schedule/:jobId">
          {editedJob && (
            <JobEditor
              key={editedJob.id}
              job={editedJob}
              overview={model.overview}
              projects={projects}
              projectId={editedJob.projectId}
              error={jobs.error}
              onSave={async (job) =>
                (await jobs.update(editedJob.id, job)) && navigate(scheduleAddress(job.projectId))
              }
              onDelete={async () =>
                (await jobs.remove(editedJob.id)) && navigate(scheduleAddress(editedJob.projectId))
              }
              onAskRun={async (run) => {
                const keptPath = await jobs.keepRun(editedJob.id, run.ranAt);

                if (keptPath) {
                  navigate(`/?file=${encodeURIComponent(keptPath)}`);
                }
              }}
            />
          )}
        </Route>
        <Route path="/flows">
          <div class="min-h-0 flex-1 overflow-y-auto px-4">
            <div class="mx-auto max-w-2xl py-6">
              <Flows
                flows={flows.flows}
                jobs={jobs.jobs ?? []}
                projects={projects}
                projectId={null}
                error={flows.error}
                onRun={flows.run}
                onStop={flows.stop}
              />
            </div>
          </div>
        </Route>
        <Route path="/flows/new">
          <FlowEditor
            flow={null}
            projectId={openingProjectId(search)}
            projects={projects}
            jobs={jobs.jobs ?? []}
            flows={flows.flows ?? []}
            overview={model.overview}
            error={flows.error}
            onSave={async (flow) => {
              const flowId = await flows.create(flow);

              if (flowId) {
                navigate(flowAddress(flowId), { replace: true });
              }

              return flowId !== null;
            }}
            onDelete={() => undefined}
            onRun={() => undefined}
            onStop={() => undefined}
            onAnswerHandover={async () => undefined}
            onPause={() => undefined}
          />
        </Route>
        <Route path="/flows/:flowId">
          {editedFlow && (
            <FlowEditor
              key={editedFlow.id}
              flow={editedFlow}
              projectId={editedFlow.projectId}
              projects={projects}
              jobs={jobs.jobs ?? []}
              flows={flows.flows ?? []}
              overview={model.overview}
              error={flows.error}
              onSave={(flow) => flows.update(editedFlow.id, flow)}
              onDelete={async () => (await flows.remove(editedFlow.id)) && navigate('/flows')}
              onRun={() => void flows.run(editedFlow.id)}
              onStop={(runId) => void flows.stop(editedFlow.id, runId)}
              onAnswerHandover={(runId, targetFlowId, start) =>
                flows.answerHandover({ flowId: editedFlow.id, runId, targetFlowId }, start)
              }
              onPause={(paused) => void flows.update(editedFlow.id, { paused })}
            />
          )}
        </Route>
        <Route path="/files">
          <Files />
        </Route>
        <Route path="/project/:projectId/:tab?">
          {(params) => (
            <Project
              key={params.projectId}
              projectId={params.projectId}
              activeTab={projectTab(params.tab)}
              sessions={sessions}
              projects={projects}
              flows={flows.flows}
              jobs={jobs.jobs ?? []}
              flowsError={flows.error}
              jobsError={jobs.error}
              onPauseJob={jobs.pause}
              onResumeJob={jobs.resume}
              onRunJob={jobs.runNow}
              onRunFlow={flows.run}
              onStopFlow={flows.stop}
              onUpdateSession={onUpdateSession}
              onDuplicateSession={onDuplicateSession}
              onDeleteSession={onDeleteSession}
            />
          )}
        </Route>
        <Route path="/inbox">
          <Inbox
            items={inbox.items}
            onApproval={(sessionId, choice) => void inbox.answerApproval(sessionId, choice)}
            onHandover={(item, start) => void inbox.answerHandover(item, start)}
          />
        </Route>
        <Route path="/settings/memory">
          <Memory />
        </Route>
        <Route path="/settings/skills">
          <Skills />
        </Route>
        <Route path="/settings/model">
          <Models choice={modelChoice} onChanged={model.refresh} />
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
        <Route path="/settings/activity">
          <Activity />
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
            openingProject={openingProject}
            startingMode={chatStartingMode(activeSession, sessionProject ?? openingProject)}
            defaultMode={(sessionProject ?? openingProject)?.replyMode ?? null}
            modelChoice={modelChoice}
            waitingLabel={waitingLabel(model.overview, model.activeModel)}
            otherChatsRunning={otherChatsRunning(sessions, activeSessionId)}
            contextLimit={model.overview?.contextTokens ?? null}
            compacting={activeSession?.compacting ?? false}
            estimatedContextTokens={activeSession?.estimatedContextTokens ?? null}
            approvesUnasked={
              activeSession?.approvesUnasked ?? openingProject?.approvesUnasked ?? false
            }
            onApprovesUnasked={onApprovesUnasked}
            helpers={activeSession?.helpers ?? []}
            proposingProject={proposingProject(inbox.items, sessionProject)}
            pictureFolder={(sessionProject ?? openingProject)?.folder ?? ''}
            watchedRun={
              watchedJob && {
                jobId: watchedJob.id,
                jobName: watchedJob.name,
                running: watchedJob.running,
              }
            }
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
