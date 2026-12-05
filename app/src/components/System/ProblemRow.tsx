import type { Problem } from '../../model';
import { dateTime } from '../../utility/time';
import { Icon } from '../Icon';

interface ProblemRowProps {
  problem: Problem;
}

export function ProblemRow({ problem }: ProblemRowProps) {
  return (
    <li class="flex items-start gap-3 px-4 py-3">
      <Icon
        name="alert"
        class={`mt-0.5 size-4 shrink-0 ${problem.level === 'error' ? 'text-danger' : 'text-muted'}`}
      />
      <div class="min-w-0 flex-1">
        <p class="text-sm leading-relaxed break-words">{problem.message}</p>
        <p class="text-xs text-muted">
          {problem.source}
          {problem.at && ` · ${dateTime(problem.at)}`}
          {problem.count > 1 && ` · ${problem.count} times`}
        </p>
      </div>
    </li>
  );
}
