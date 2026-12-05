import { Link } from 'wouter-preact';
import type { SearchHit } from '../../model';

interface SearchHitRowProps {
  hit: SearchHit;
}

export function SearchHitRow({ hit }: SearchHitRowProps) {
  return (
    <li>
      <Link
        href={`/chat/${hit.sessionId}#message-${hit.messageId}`}
        class="focus-ring flex flex-col gap-0.5 rounded-lg px-3 py-2 transition-colors hover:bg-raised"
      >
        <span class="truncate text-xs text-muted">{hit.title ?? 'Chat'}</span>
        <span class="line-clamp-2 text-sm text-ink/80">
          {hit.parts.map((part, index) =>
            part.match ? (
              <mark key={index} class="rounded-sm bg-accent/25 text-ink">
                {part.text}
              </mark>
            ) : (
              part.text
            ),
          )}
        </span>
      </Link>
    </li>
  );
}
