import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { ProjectChanges, ProjectDetail, ReplyMode } from '../model';
import { deleteProject, errorMessage, getProject, updateProject } from '../service';
import { useChatChanges } from './use-chat-changes';

/**
 * One project and what its owner can change: its name, what its chats are told, and the notes
 * the assistant keeps. The notes are read again whenever a reply ends, since a reply is what
 * adds to them, but never over words that are being typed.
 */
export function useProject(projectId: string) {
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [name, setName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const shown = useRef<ProjectDetail | null>(null);
  const typed = useRef({ name, instructions, notes });

  typed.current = { name, instructions, notes };

  const take = useCallback((latest: ProjectDetail) => {
    const previous = shown.current;

    // A field follows the server unless its owner has changed it and not saved.
    if (!previous || typed.current.name === previous.name) {
      setName(latest.name);
    }

    if (!previous || typed.current.instructions === previous.instructions) {
      setInstructions(latest.instructions);
    }

    if (!previous || typed.current.notes === previous.notes) {
      setNotes(latest.notes);
    }

    shown.current = latest;
    setProject(latest);
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    const { data, error: readError } = await getProject(projectId);

    if (data) {
      take(data);
    } else {
      setError(errorMessage(readError));
    }
  }, [projectId, take]);

  useEffect(() => {
    shown.current = null;
    setProject(null);
    setConfirmingDelete(false);
    void refresh();
  }, [refresh]);

  useChatChanges((change) => {
    if (change.type === 'projects' || (change.type === 'session' && !change.running)) {
      void refresh();
    }
  });

  const save = useCallback(
    async (changes: ProjectChanges) => {
      setSaving(true);

      const { data, error: saveError } = await updateProject(projectId, changes);

      setSaving(false);

      if (data) {
        // What was just saved is what the server now holds, so nothing typed is left behind.
        shown.current = null;
        take(data);
      } else {
        setError(errorMessage(saveError));
      }
    },
    [projectId, take],
  );

  /** Ends the project and resolves true when it is gone. Its chats and files are kept. */
  const remove = useCallback(async (): Promise<boolean> => {
    const { error: deleteError } = await deleteProject(projectId);

    if (deleteError) {
      setError(errorMessage(deleteError));
    }

    return !deleteError;
  }, [projectId]);

  return {
    project,
    name,
    setName,
    instructions,
    setInstructions,
    notes,
    setNotes,
    error,
    saving,
    nameUnsaved: project !== null && name.trim() !== project.name,
    instructionsUnsaved: project !== null && instructions.trim() !== project.instructions,
    notesUnsaved: project !== null && notes !== project.notes,
    saveName: () => save({ name: name.trim() }),
    saveInstructions: () => save({ instructions: instructions.trim() }),
    approveProposal: (proposedInstructions: string) => save({ instructions: proposedInstructions }),
    declineProposal: () => save({ declineProposal: true }),
    toggleApprovesUnasked: () => save({ approvesUnasked: !project?.approvesUnasked }),
    togglePinned: () => save({ pinned: !project?.pinned }),
    chooseReplyMode: (replyMode: ReplyMode | null) => save({ replyMode }),
    saveNotes: () => save({ notes }),
    confirmingDelete,
    setConfirmingDelete,
    remove,
  };
}
