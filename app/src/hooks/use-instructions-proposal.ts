import { useCallback, useEffect, useState } from 'preact/hooks';
import { errorMessage, getProject, updateProject } from '../service';

interface InstructionsProposalOptions {
  /** The chat's project; null for a chat that is in none. */
  projectId: string | null;
  /** The start of the instructions waiting for approval, as the inbox has it; null when none wait. */
  opening: string | null;
}

/**
 * The instructions a chat proposed for its project, in full, while they wait for approval, and
 * the answers that can be given from the chat itself.
 */
export function useInstructionsProposal({ projectId, opening }: InstructionsProposalOptions) {
  const [proposal, setProposal] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);

    if (!projectId || opening === null) {
      setProposal(null);

      return;
    }

    let current = true;

    void getProject(projectId).then(({ data }) => {
      if (current) {
        setProposal(data?.proposedInstructions ?? null);
      }
    });

    return () => {
      current = false;
    };
  }, [projectId, opening]);

  const answer = useCallback(
    async (approve: boolean) => {
      if (!projectId || proposal === null) {
        return;
      }

      setSaving(true);

      const { error: saveError } = await updateProject(
        projectId,
        approve ? { instructions: proposal } : { declineProposal: true },
      );

      setSaving(false);

      if (saveError) {
        setError(errorMessage(saveError));

        return;
      }

      setProposal(null);
    },
    [projectId, proposal],
  );

  return {
    proposal,
    saving,
    error,
    approve: () => void answer(true),
    decline: () => void answer(false),
  };
}
