import { WORKSPACE_PLACE } from '../../model';
import { FileBrowser } from '../FileBrowser';

export function Files() {
  return (
    <div class="min-h-0 flex-1 overflow-y-auto px-4">
      <div class="mx-auto max-w-3xl py-6">
        <FileBrowser
          place={WORKSPACE_PLACE}
          rootLabel="Workspace"
          emptyText="Nothing here yet. Files you send and files Achilles writes appear here."
        />
      </div>
    </div>
  );
}
