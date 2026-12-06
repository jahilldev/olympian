import { Link } from 'wouter-preact';
import { PROJECT_TABS, type ProjectTab } from '../../model';
import { projectAddress } from '../../utility/projects';

interface ProjectTabsProps {
  projectId: string;
  activeTab: ProjectTab;
}

export function ProjectTabs({ projectId, activeTab }: ProjectTabsProps) {
  return (
    <nav
      class="flex justify-between overflow-x-auto border-b border-line [scrollbar-width:none] sm:justify-start"
      aria-label="Project"
    >
      {PROJECT_TABS.map(({ tab, label }) => (
        <Link
          key={tab}
          href={projectAddress(projectId, tab)}
          class={`focus-ring -mb-px shrink-0 rounded-t-md border-b-2 px-1.5 py-2 text-[13px] font-medium sm:px-3 sm:text-sm transition-colors ${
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
