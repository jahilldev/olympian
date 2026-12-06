import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Project } from '../model';
import { createProject, listProjects } from '../service';
import { useChatChanges } from './use-chat-changes';

/** Every project, kept current as chats join and leave them on any device, and making a new one. */
export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);

  const refresh = useCallback(async () => {
    const { data } = await listProjects().catch(() => ({ data: undefined }));

    if (data) {
      setProjects(data);
    }
  }, []);

  /** Makes a project and resolves with its id, or null when it could not be made. */
  const create = useCallback(
    async (name: string): Promise<string | null> => {
      const { data } = await createProject(name);

      await refresh();

      return data?.id ?? null;
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useChatChanges((change) => {
    if (change.type === 'projects' || change.type === 'sessions') {
      void refresh();
    }
  });

  return { projects, create };
}
