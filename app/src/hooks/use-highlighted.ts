import { useEffect, useState } from 'preact/hooks';
import { HIGHLIGHT_TEXT_LIMIT } from '../model';

/**
 * A file's text as coloured HTML, or null while the colouring loads and for text that is shown
 * plain: no language, or too long. The highlighter is fetched the first time a script is opened,
 * so no one who only chats pays for it.
 */
export function useHighlighted(text: string, language: string | null): string | null {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    setHtml(null);

    if (!language || text.length > HIGHLIGHT_TEXT_LIMIT) {
      return;
    }

    let current = true;

    void import('highlight.js/lib/common')
      .then(({ default: highlighter }) => {
        if (current) {
          // The highlighter escapes the text it is given; what comes back is only its own spans.
          setHtml(highlighter.highlight(text, { language }).value);
        }
      })
      .catch(() => undefined);

    return () => {
      current = false;
    };
  }, [text, language]);

  return html;
}
