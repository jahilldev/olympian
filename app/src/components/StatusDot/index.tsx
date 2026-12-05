interface StatusDotProps {
  /** Null while the first check is still out. */
  reachable: boolean | null;
}

export function StatusDot({ reachable }: StatusDotProps) {
  if (reachable === null) {
    return <span class="size-2 rounded-full bg-muted/50" aria-label="Checking the assistant" />;
  }

  return reachable ? (
    <span class="size-2 rounded-full bg-ok" aria-label="The assistant is online" />
  ) : (
    <span class="size-2 rounded-full bg-danger" aria-label="The assistant is offline" />
  );
}
