import { PROJECT_NAME_MAX_LENGTH, type ReplyMode } from '../../model';
import { Switch } from '../Switch';
import { ReplyModeSetting } from './ReplyModeSetting';

interface ProjectSettingsProps {
  name: string;
  unsaved: boolean;
  saving: boolean;
  /** Whether a chat started in the project approves what the assistant asks to do by itself. */
  approvesUnasked: boolean;
  /** Whether the project is kept at the top of the list of projects. */
  pinned: boolean;
  /** How much thinking a message in the project's chats starts with; null is Standard. */
  replyMode: ReplyMode | null;
  confirmingDelete: boolean;
  onName: (name: string) => void;
  onSave: () => void;
  onToggleApprovesUnasked: () => void;
  onTogglePinned: () => void;
  onReplyMode: (replyMode: ReplyMode | null) => void;
  onConfirmDelete: (confirming: boolean) => void;
  onDelete: () => void;
}

/** A project's name, how its chats start, and the way to end it. */
export function ProjectSettings(props: ProjectSettingsProps) {
  const { name, unsaved, saving, approvesUnasked, pinned, confirmingDelete } = props;

  return (
    <div class="flex flex-col gap-5">
      <div class="flex items-end gap-3">
        <label class="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium">
          Name
          <input
            class="focus-ring rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] font-normal"
            maxLength={PROJECT_NAME_MAX_LENGTH}
            value={name}
            onInput={(event) => props.onName(event.currentTarget.value)}
          />
        </label>
        <button
          type="button"
          class="focus-ring rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink transition-opacity disabled:opacity-40"
          disabled={!unsaved || saving || !name.trim()}
          onClick={props.onSave}
        >
          Save
        </button>
      </div>
      <div class="flex items-center gap-4 border-t border-line pt-5">
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <p class="text-sm font-medium">Pin to the top</p>
          <p class="text-sm text-muted">Keeps the project above the others in the sidebar.</p>
        </div>
        <Switch
          label="Pin to the top"
          on={pinned}
          disabled={saving}
          onToggle={props.onTogglePinned}
        />
      </div>
      <ReplyModeSetting replyMode={props.replyMode} saving={saving} onPick={props.onReplyMode} />
      <div class="flex items-center gap-4 border-t border-line pt-5">
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <p class="text-sm font-medium">Approve everything in new chats</p>
          <p class="text-sm text-muted">
            A chat started here runs tools and services without asking. Each chat can still be
            changed from its own settings.
          </p>
        </div>
        <Switch
          label="Approve everything in new chats"
          on={approvesUnasked}
          disabled={saving}
          onToggle={props.onToggleApprovesUnasked}
        />
      </div>
      <div class="flex flex-col gap-3 border-t border-line pt-5">
        <p class="text-sm text-muted">
          Deleting the project keeps everything in it: its chats become ordinary chats, its tasks
          and watches carry on outside it, and its folder stays in the workspace.
        </p>
        {confirmingDelete ? (
          <div class="flex items-center gap-3">
            <button
              type="button"
              class="focus-ring rounded-full bg-danger px-5 py-2 text-sm font-medium text-white"
              onClick={props.onDelete}
            >
              Delete the project
            </button>
            <button
              type="button"
              class="focus-ring rounded-full border border-line px-4 py-2 text-sm text-muted hover:text-ink"
              onClick={() => props.onConfirmDelete(false)}
            >
              Keep it
            </button>
          </div>
        ) : (
          <button
            type="button"
            class="focus-ring self-start rounded-full border border-line px-4 py-2 text-sm text-danger"
            onClick={() => props.onConfirmDelete(true)}
          >
            Delete project
          </button>
        )}
      </div>
    </div>
  );
}
