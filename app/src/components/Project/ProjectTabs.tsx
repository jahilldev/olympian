import { useCallback, useState } from 'preact/hooks';
import { Link } from 'wouter-preact';
import { useFloatingMenu } from '../../hooks/use-floating-menu';
import { PROJECT_TABS, type ProjectTab } from '../../model';
import { projectAddress } from '../../utility/projects';
import { FloatingMenu } from '../FloatingMenu';
import { Icon } from '../Icon';

interface ProjectTabsProps {
  projectId: string;
  activeTab: ProjectTab;
}

const TAB_CLASS =
  'focus-ring -mb-px shrink-0 rounded-t-md border-b-2 px-2.5 py-2 text-sm font-medium transition-colors sm:px-3';

const ACTIVE_CLASS = 'border-accent text-ink';

const IDLE_CLASS = 'border-transparent text-muted hover:text-ink';

/** A project's pages as a row of tabs. On a phone the ones that do not fit are behind a menu at its end. */
export function ProjectTabs({ projectId, activeTab }: ProjectTabsProps) {
  const [open, setOpen] = useState(false);
  const menu = useFloatingMenu(
    open,
    useCallback(() => setOpen(false), []),
  );
  const menuTabs = PROJECT_TABS.filter(({ inPhoneMenu }) => inPhoneMenu);
  const activeInMenu = menuTabs.some(({ tab }) => tab === activeTab);

  return (
    <nav class="flex border-b border-line" aria-label="Project">
      {PROJECT_TABS.map(({ tab, label, inPhoneMenu }) => (
        <Link
          key={tab}
          href={projectAddress(projectId, tab)}
          class={`${TAB_CLASS} ${tab === activeTab ? ACTIVE_CLASS : IDLE_CLASS} ${
            inPhoneMenu ? 'hidden sm:block' : ''
          }`}
          aria-current={tab === activeTab ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
      <button
        ref={menu.anchorRef}
        type="button"
        class={`${TAB_CLASS} ml-auto sm:hidden ${activeInMenu ? ACTIVE_CLASS : IDLE_CLASS}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More of the project"
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" class="size-5" />
      </button>
      {open && (
        <FloatingMenu
          menuRef={menu.menuRef}
          place={menu.place}
          role="menu"
          label="More of the project"
        >
          {menuTabs.map(({ tab, label }) => (
            <Link
              key={tab}
              href={projectAddress(projectId, tab)}
              role="menuitem"
              class={`focus-ring flex items-center rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-raised ${
                tab === activeTab ? 'font-medium text-accent' : ''
              }`}
              aria-current={tab === activeTab ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </FloatingMenu>
      )}
    </nav>
  );
}
