/** What a chat's working helpers are called, by how many there are. */
export function helpersHeading(helperCount: number): string {
  return helperCount === 1
    ? 'A helper is working on this'
    : `${helperCount} helpers are working on this`;
}

/** When a helper started, as a time of day on this device. */
export function helperStartTime(startedAt: string): string {
  return new Date(startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** What a chat's finished helpers are called, by how many there were. */
export function finishedHelpersHeading(helperCount: number): string {
  return helperCount === 1 ? 'A helper finished' : `${helperCount} helpers finished`;
}

/** How many helpers a results message Hermes added reports on; one when it does not say. */
export function finishedHelperCount(content: string): number {
  const reportedCount = /(\d+) subagent/.exec(content)?.[1];

  return reportedCount ? Number(reportedCount) : 1;
}
