import type { IconName } from '../components/Icon/paths';

/**
 * The icon that says where a page is, the same one its entry has in the menu: the clock for the
 * schedule, the flow mark for flows, the folder for files and for anything in a project, the
 * cog for settings, the bell for what is waiting, and the speech bubble for a chat in no project.
 */
export function pageIcon(location: string, inProject: boolean): IconName {
  if (location.startsWith('/schedule')) {
    return 'clock';
  }

  if (location.startsWith('/flows')) {
    return 'flow';
  }

  if (location === '/inbox') {
    return 'bell';
  }

  if (location.startsWith('/settings')) {
    return 'settings';
  }

  return inProject || location.startsWith('/project/') || location === '/files' ? 'folder' : 'chat';
}
