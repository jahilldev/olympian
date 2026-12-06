import { PROJECT_INSTRUCTIONS_MAX_LENGTH, PROJECT_NAME_MAX_LENGTH } from '../../model';

interface ProjectSettingsProps {
  name: string;
  instructions: string;
  unsaved: boolean;
  saving: boolean;
  confirmingDelete: boolean;
  onName: (name: string) => void;
  onInstructions: (instructions: string) => void;
  onSave: () => void;
  onConfirmDelete: (confirming: boolean) => void;
  onDelete: () => void;
}

const FIELD_LABEL_CLASS = 'flex flex-col gap-1.5 text-sm font-medium';

export function ProjectSettings(props: ProjectSettingsProps) {
  const { name, instructions, unsaved, saving, confirmingDelete } = props;

  return (
    <div class="flex flex-col gap-5">
      <label class={FIELD_LABEL_CLASS}>
        Name
        <input
          class="focus-ring rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] font-normal"
          maxLength={PROJECT_NAME_MAX_LENGTH}
          value={name}
          onInput={(event) => props.onName(event.currentTarget.value)}
        />
      </label>
      <label class={FIELD_LABEL_CLASS}>
        Instructions
        <span class="font-normal text-muted">
          What every chat in this project is told: what it is for, what to assume, how you want the
          work done. A change applies from the next message.
        </span>
        <textarea
          class="focus-ring min-h-[14rem] w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 text-[15px] leading-relaxed font-normal"
          maxLength={PROJECT_INSTRUCTIONS_MAX_LENGTH}
          placeholder="For example: This is the kitchen refit. Prices in pounds, including VAT. Keep quotes as PDFs in the quotes folder."
          value={instructions}
          onInput={(event) => props.onInstructions(event.currentTarget.value)}
        />
      </label>
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="focus-ring rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-ink transition-opacity disabled:opacity-40"
          disabled={!unsaved || saving || !name.trim()}
          onClick={props.onSave}
        >
          Save
        </button>
        <span class="ml-auto text-xs text-muted tabular-nums">
          {instructions.length} / {PROJECT_INSTRUCTIONS_MAX_LENGTH}
        </span>
      </div>
      <div class="flex flex-col gap-3 border-t border-line pt-5">
        <p class="text-sm text-muted">
          Deleting the project keeps everything in it: its chats become ordinary chats, and its
          folder stays in the workspace.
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
