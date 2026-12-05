import { useState } from 'preact/hooks';
import { LOAD_CHART_SIZE, LOAD_HISTORY_SAMPLES, LOAD_POLL_INTERVAL_MS } from '../../model';
import { percent, plotPaths, plotPoints } from '../../utility/system';

interface LoadChartProps {
  title: string;
  /** The latest figure in words, such as "24 GB of 31 GB". */
  readout: string;
  /** A line beneath the plot, when there is something to say. */
  note?: string;
  /** Each sample from 0 to 1, oldest first. */
  shares: number[];
  /** What each sample reads as under the pointer; a percentage when absent. */
  sampleLabels?: string[];
  /** Draws the plot in the warning colour. */
  tight?: boolean;
}

/** One measure over the last few minutes. The sample under the pointer is read out in place of the latest. */
export function LoadChart(props: LoadChartProps) {
  const { title, readout, note, shares, sampleLabels, tight = false } = props;
  const [inspectedIndex, setInspectedIndex] = useState<number | null>(null);
  const { width, height } = LOAD_CHART_SIZE;
  const points = plotPoints(shares, { width, height, capacity: LOAD_HISTORY_SAMPLES });
  const { line, area } = plotPaths(points, height);
  const inspected = inspectedIndex === null ? undefined : points[inspectedIndex];
  const secondsAgo =
    inspectedIndex === null
      ? 0
      : Math.round(((shares.length - 1 - inspectedIndex) * LOAD_POLL_INTERVAL_MS) / 1000);
  const latestShare = shares.at(-1) ?? 0;

  const inspect = (event: PointerEvent) => {
    const plot = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
    const pointerX = ((event.clientX - plot.left) / plot.width) * width;
    const nearestIndex = points.reduce(
      (nearest, point, index) =>
        Math.abs(point.x - pointerX) < Math.abs(points[nearest].x - pointerX) ? index : nearest,
      0,
    );

    setInspectedIndex(points.length > 0 ? nearestIndex : null);
  };

  return (
    <figure class="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
      <figcaption class="flex items-baseline justify-between gap-3">
        <h2 class="text-[15px] font-medium">{title}</h2>
        <p class="text-sm text-muted tabular-nums" aria-live="off">
          {inspected && inspectedIndex !== null
            ? `${sampleLabels?.[inspectedIndex] ?? percent(shares[inspectedIndex])} · ${secondsAgo === 0 ? 'now' : `${secondsAgo}s ago`}`
            : readout}
        </p>
      </figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        class={`h-14 w-full touch-none overflow-visible ${tight ? 'text-danger' : 'text-accent'}`}
        role="img"
        aria-label={`${title}: ${percent(latestShare)} now`}
        onPointerMove={inspect}
        onPointerDown={inspect}
        onPointerLeave={() => setInspectedIndex(null)}
      >
        <line
          x1="0"
          x2={width}
          y1={height / 2}
          y2={height / 2}
          class="stroke-line"
          stroke-dasharray="2 4"
          vector-effect="non-scaling-stroke"
        />
        <line
          x1="0"
          x2={width}
          y1={height}
          y2={height}
          class="stroke-line"
          vector-effect="non-scaling-stroke"
        />
        <path d={area} fill="currentColor" fill-opacity="0.12" />
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
        {inspected && (
          <line
            x1={inspected.x}
            x2={inspected.x}
            y1="0"
            y2={height}
            class="stroke-muted"
            vector-effect="non-scaling-stroke"
          />
        )}
      </svg>
      {note && <p class="text-xs text-muted">{note}</p>}
    </figure>
  );
}
