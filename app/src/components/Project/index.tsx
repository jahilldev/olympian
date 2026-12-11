import { Link, useLocation } from 'wouter-preact';
import { useProject } from '../../hooks/use-project';
import type {
  Flow,
  Job,
  Project as ProjectSummary,
  ProjectTab,
  Session,
  SessionChanges,
} from '../../model';
import { projectFlows } from '../../utility/flows';
import { projectJobs } from '../../utility/schedule';
import { newChatAddress, projectAddress, projectSessions } from '../../utility/projects';
import { FileBrowser } from '../FileBrowser';
import { Flows } from '../Flows';
import { Icon } from '../Icon';
import { Schedule } from '../Schedule';
import { ProjectChats } from './ProjectChats';
import { ProjectInstructions } from './ProjectInstructions';
import { ProjectNotes } from './ProjectNotes';
import { ProjectSettings } from './ProjectSettings';
import { ProjectTabs } from './ProjectTabs';

interface ProjectProps {
  projectId: string;
  activeTab: ProjectTab;
  sessions: Session[];
  /** Every project, for moving a chat to another. */
  projects: ProjectSummary[];
  /** Every flow, null while the first load is out; the page shows the project's own. */
  flows: Flow[] | null;
  jobs: Job[];
  flowsError: string | null;
  jobsError: string | null;
  onPauseJob: (jobId: string) => void;
  onResumeJob: (jobId: string) => void;
  onRunJob: (jobId: string) => void;
  onRunFlow: (flowId: string) => void;
  onStopFlow: (flowId: string, runId: string) => void;
  onUpdateSession: (sessionId: string, changes: SessionChanges) => void;
  onDuplicateSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
}

export function Project(props: ProjectProps) {
  const { projectId, activeTab, sessions } = props;
  const [, navigate] = useLocation();
  const state = useProject(projectId);
  const { project } = state;

  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto flex max-w-3xl flex-col gap-5 py-6">
        {state.error && <p class="text-sm text-danger">{state.error}</p>}
        {project && (
          <>
            {/* A phone's top bar already carries the project's name, so the heading is the wide screen's alone. */}
            <div class="hidden items-center gap-3 md:flex">
              <Icon name="folder" class="size-6 shrink-0 text-accent" />
              <h2 class="min-w-0 flex-1 truncate font-display text-2xl tracking-tight">
                {project.name}
              </h2>
              <Link
                href={newChatAddress(project.id)}
                class="focus-ring flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink"
              >
                <Icon name="plus" class="size-4" />
                New chat
              </Link>
            </div>
            <ProjectTabs projectId={project.id} activeTab={activeTab} />
            {activeTab === 'chats' && (
              <Link
                href={newChatAddress(project.id)}
                class="focus-ring flex items-center gap-1.5 self-start rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink md:hidden"
              >
                <Icon name="plus" class="size-4" />
                New chat
              </Link>
            )}
            {activeTab === 'chats' && (
              <ProjectChats
                sessions={projectSessions(sessions, project.id)}
                projects={props.projects}
                onUpdate={props.onUpdateSession}
                onDuplicate={props.onDuplicateSession}
                onDelete={props.onDeleteSession}
              />
            )}
            {activeTab === 'flows' && (
              <Flows
                flows={props.flows && projectFlows(props.flows, project.id)}
                jobs={props.jobs}
                projectId={project.id}
                error={props.flowsError}
                onRun={props.onRunFlow}
                onStop={props.onStopFlow}
              />
            )}
            {activeTab === 'files' && (
              <FileBrowser
                place={{ pagePath: projectAddress(project.id, 'files'), rootPath: project.folder }}
                rootLabel={project.name}
                emptyText="Nothing here yet. Files the project's chats write or download appear here, and anything you upload is theirs to use."
              />
            )}
            {activeTab === 'notes' && (
              <ProjectNotes
                notes={state.notes}
                notesFile={`${project.folder}/NOTES.md`}
                unsaved={state.notesUnsaved}
                saving={state.saving}
                onInput={state.setNotes}
                onSave={() => void state.saveNotes()}
              />
            )}
            {activeTab === 'schedule' && (
              <Schedule
                jobs={projectJobs(props.jobs, project.id)}
                projectId={project.id}
                error={props.jobsError}
                onPause={props.onPauseJob}
                onResume={props.onResumeJob}
                onRunNow={props.onRunJob}
              />
            )}
            {activeTab === 'instructions' && (
              <ProjectInstructions
                instructions={state.instructions}
                proposal={project.proposedInstructions}
                onApprove={(proposal) => void state.approveProposal(proposal)}
                onDecline={() => void state.declineProposal()}
                unsaved={state.instructionsUnsaved}
                saving={state.saving}
                onInstructions={state.setInstructions}
                onSave={() => void state.saveInstructions()}
              />
            )}
            {activeTab === 'settings' && (
              <ProjectSettings
                name={state.name}
                unsaved={state.nameUnsaved}
                saving={state.saving}
                approvesUnasked={project.approvesUnasked}
                confirmingDelete={state.confirmingDelete}
                onName={state.setName}
                onSave={() => void state.saveName()}
                pinned={project.pinned}
                replyMode={project.replyMode}
                onReplyMode={(replyMode) => void state.chooseReplyMode(replyMode)}
                onToggleApprovesUnasked={() => void state.toggleApprovesUnasked()}
                onTogglePinned={() => void state.togglePinned()}
                onConfirmDelete={state.setConfirmingDelete}
                onDelete={async () => (await state.remove()) && navigate('/')}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
