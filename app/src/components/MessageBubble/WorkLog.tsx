import type { ToolUse } from '../../model';
import { toolLabel, toolsSummary } from '../../utility/run';
import { Icon } from '../Icon';

interface WorkLogProps {
  tools: ToolUse[];
  thinking: string | null;
}

/** What went into a reply, folded to one line until it is opened. */
export function WorkLog({ tools, thinking }: WorkLogProps) {
  if (tools.length === 0 && !thinking) {
    return null;
  }

  return (
    <details class="group text-xs text-muted">
      <summary class="focus-ring flex cursor-pointer list-none items-center gap-1 rounded-md py-0.5 hover:text-ink [&::-webkit-details-marker]:hidden">
        <Icon name="chevron" class="size-3 shrink-0 transition-transform group-open:rotate-90" />
        <span class="truncate">
          {tools.length > 0 ? toolsSummary(tools) : 'Thought it through'}
        </span>
      </summary>
      <div class="mt-1.5 ml-1.5 flex flex-col gap-2 border-l border-line pl-3">
        {thinking && <p class="leading-relaxed whitespace-pre-wrap">{thinking}</p>}
        {tools.length > 0 && (
          <ul class="flex flex-col gap-1">
            {tools.map((tool, index) => (
              <li key={index} class="flex gap-2">
                <span class="shrink-0 font-medium text-ink/80">{toolLabel(tool.name)}</span>
                {tool.detail && (
                  <span class="truncate font-mono text-[11px] leading-4">{tool.detail}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
