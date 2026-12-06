import { useMemo } from 'preact/hooks';
import { useHighlighted } from '../../hooks/use-highlighted';
import { lineNumbers } from '../../utility/files';

interface CodeViewProps {
  text: string;
  /** The language to colour the text as; null shows it plain. */
  language: string | null;
}

/** A text file with its lines numbered, coloured when it is a script or data in a known language. */
export function CodeView({ text, language }: CodeViewProps) {
  const highlighted = useHighlighted(text, language);
  const numbers = useMemo(() => lineNumbers(text), [text]);

  return (
    <div class="flex overflow-x-auto rounded-xl border border-line bg-surface font-mono text-xs leading-5">
      <pre
        class="sticky left-0 shrink-0 border-r border-line bg-surface py-3 pr-3 pl-4 text-right text-muted/70 select-none"
        aria-hidden="true"
      >
        {numbers}
      </pre>
      {highlighted === null ? (
        <pre class="px-4 py-3">{text}</pre>
      ) : (
        // The HTML is the highlighter's own spans around text it has escaped.
        <pre class="code-text px-4 py-3" dangerouslySetInnerHTML={{ __html: highlighted }} />
      )}
    </div>
  );
}
