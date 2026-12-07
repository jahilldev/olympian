import { useCallback, useEffect, useState } from 'preact/hooks';
import type { Project } from '../model';
import { createProject, listProjects, updateProject } from '../service';
import { useChatChanges } from './use-chat-changes';

/**
 * Every project, kept current as chats join and leave them on any device, with making a new one
 * and pinning one to the top.
 */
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

  const togglePinned = useCallback(
    async (project: Project) => {
      await updateProject(project.id, { pinned: !project.pinned });
      await refresh();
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

  return { projects, create, togglePinned };
}
