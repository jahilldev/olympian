import type { WorkEntry } from '../../model';
import { Icon } from '../Icon';

interface ToolRequestProps {
  tool: Extract<WorkEntry, { kind: 'tool' }>;
}

/** One thing a tool was asked, with how it went. */
export function ToolRequest({ tool }: ToolRequestProps) {
  return (
    <li class="flex min-w-0 items-center gap-2 text-muted">
      <span class="grid size-3.5 shrink-0 place-items-center">
        {tool.status === 'started' && <span class="dot-pulse size-1.5 rounded-full bg-accent" />}
        {tool.status === 'completed' && <Icon name="check" class="size-3 text-ok/80" />}
        {tool.status === 'failed' && <Icon name="close" class="size-3 text-danger" />}
      </span>
      <span class="truncate font-mono text-[11.5px]">{tool.detail}</span>
    </li>
  );
}
