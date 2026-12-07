import type { ConnectionSuggestion } from '../../model';

interface ClientSetupStepsProps {
  steps: NonNullable<ConnectionSuggestion['client']>['singleAccount'];
}

/** The steps that make a sign-in client on the service's own pages, in the order they are done. */
export function ClientSetupSteps({ steps }: ClientSetupStepsProps) {
  return (
    <ol class="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-muted">
      {steps.map((step) => (
        <li key={step.instruction}>
          {step.instruction}
          {step.url && (
            <>
              {' '}
              <a href={step.url} target="_blank" rel="noreferrer" class="text-accent">
                Open the page
              </a>
            </>
          )}
          {step.copy && (
            <code class="mt-1 block rounded-md bg-raised px-2 py-1 text-xs break-all whitespace-pre-line text-ink select-all">
              {step.copy}
            </code>
          )}
        </li>
      ))}
    </ol>
  );
}
