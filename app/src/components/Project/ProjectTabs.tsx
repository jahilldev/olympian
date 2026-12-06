import { Link } from 'wouter-preact';
import { PROJECT_TABS, type ProjectTab } from '../../model';
import { projectAddress } from '../../utility/projects';

interface ProjectTabsProps {
  projectId: string;
  activeTab: ProjectTab;
}

export function ProjectTabs({ projectId, activeTab }: ProjectTabsProps) {
  return (
    <nav class="flex gap-1 border-b border-line" aria-label="Project">
      {PROJECT_TABS.map(({ tab, label }) => (
        <Link
          key={tab}
          href={projectAddress(projectId, tab)}
          class={`focus-ring -mb-px rounded-t-md border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
            tab === activeTab
              ? 'border-accent text-ink'
              : 'border-transparent text-muted hover:text-ink'
          }`}
          aria-current={tab === activeTab ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
