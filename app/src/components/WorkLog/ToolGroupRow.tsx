import { TOOL_GROUP_SHOWN, type StepGroup } from '../../model';
import { groupStatus } from '../../utility/run';
import { StepBadge } from './StepBadge';
import { ToolRequest } from './ToolRequest';

interface ToolGroupRowProps {
  group: Extract<StepGroup, { kind: 'tools' }>;
}

/** One kind of tool and each thing it was asked: a query, an address, a command. */
export function ToolGroupRow({ group }: ToolGroupRowProps) {
  const askedTools = group.tools.filter((tool) => tool.detail);
  const latestTools = askedTools.slice(-TOOL_GROUP_SHOWN);
  const earlierTools = askedTools.slice(0, -TOOL_GROUP_SHOWN);

  return (
    <li class="relative flex gap-3 pb-3 last:pb-0">
      <span class="absolute top-7 bottom-0 left-3.5 w-px bg-line [li:last-child>&]:hidden" />
      <StepBadge icon={group.icon} status={groupStatus(group.tools)} />
      <div class="min-w-0 flex-1 pt-1">
        <p class="flex items-center gap-2 text-[13px] leading-5">
          <span class="font-medium text-ink">{group.label}</span>
          {group.tools.length > 1 && (
            <span class="rounded-full bg-raised px-1.5 text-[11px] text-muted tabular-nums">
              {group.tools.length}
            </span>
          )}
        </p>
        {earlierTools.length > 0 && (
          <details class="group/earlier mt-1">
            <summary class="focus-ring cursor-pointer list-none rounded-md text-[12px] text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
              <span class="group-open/earlier:hidden">{earlierTools.length} earlier</span>
              <span class="hidden group-open/earlier:inline">Hide earlier</span>
            </summary>
            <ul class="mt-1 flex flex-col gap-1">
              {earlierTools.map((tool, index) => (
                <ToolRequest key={index} tool={tool} />
              ))}
            </ul>
          </details>
        )}
        {latestTools.length > 0 && (
          <ul class="mt-1 flex flex-col gap-1">
            {latestTools.map((tool, index) => (
              <ToolRequest key={index} tool={tool} />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
