import { useMemo } from 'preact/hooks';
import { TABLE_PREVIEW_ROWS } from '../../model';
import { tableRows } from '../../utility/files';

interface TableViewProps {
  text: string;
  delimiter: string;
}

/** A table file as a table: its first row as headings, and the first rows of a long one. */
export function TableView({ text, delimiter }: TableViewProps) {
  const [headings = [], ...rows] = useMemo(() => tableRows(text, delimiter), [text, delimiter]);
  const shownRows = rows.slice(0, TABLE_PREVIEW_ROWS);

  return (
    <div class="flex flex-col gap-2">
      <div class="overflow-x-auto rounded-xl border border-line bg-surface">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-line bg-raised">
              {headings.map((heading, column) => (
                <th key={column} class="px-3 py-2 font-medium whitespace-nowrap">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            {shownRows.map((cells, row) => (
              <tr key={row}>
                {cells.map((cell, column) => (
                  <td key={column} class="px-3 py-2 align-top tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="text-xs text-muted">
        {rows.length > shownRows.length
          ? `The first ${shownRows.length} of ${rows.length} rows. Download the file for the rest.`
          : `${rows.length} ${rows.length === 1 ? 'row' : 'rows'}`}
      </p>
    </div>
  );
}
