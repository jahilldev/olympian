interface ProjectNotesProps {
  notes: string;
  /** The notes file, as a workspace path. */
  notesFile: string;
  unsaved: boolean;
  saving: boolean;
  onInput: (notes: string) => void;
  onSave: () => void;
}

export function ProjectNotes(props: ProjectNotesProps) {
  const { notes, notesFile, unsaved, saving, onInput, onSave } = props;

  return (
    <div class="flex flex-col gap-4">
      <p class="text-sm text-muted">
        What Achilles has written down for later chats in this project. It adds a line when
        something is decided or learned; correct or prune it as you like. Every chat in the project
        reads this before it answers.
      </p>
      <textarea
        class="focus-ring min-h-[20rem] w-full resize-y rounded-xl border border-line bg-surface px-4 py-3 font-mono text-sm leading-relaxed"
        aria-label="Project notes"
        placeholder="Nothing has been noted yet."
        value={notes}
        onInput={(event) => onInput(event.currentTarget.value)}
      />
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="focus-ring rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-ink transition-opacity disabled:opacity-40"
          disabled={!unsaved || saving}
          onClick={onSave}
        >
          Save
        </button>
        <span class="ml-auto truncate font-mono text-xs text-muted">{notesFile}</span>
      </div>
    </div>
  );
}
