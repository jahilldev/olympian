import type { ComponentChildren, Ref } from 'preact';
import { createPortal } from 'preact/compat';
import type { MenuPlace } from '../../model';

interface FloatingMenuProps {
  menuRef: Ref<HTMLDivElement>;
  /** Where the menu is drawn; null until it has been measured, when it is drawn unseen. */
  place: MenuPlace | null;
  /** A menu is a list of things to do; a dialog holds settings. */
  role: 'menu' | 'dialog';
  label: string;
  /** Drawn wider, for words that would otherwise wrap. */
  wide?: boolean;
  children: ComponentChildren;
}

/**
 * The panel a floating menu is drawn in. It is drawn on the page's body, since a list that
 * scrolls or a drawer that slides would otherwise cut it off.
 */
export function FloatingMenu({ menuRef, place, role, label, wide, children }: FloatingMenuProps) {
  return createPortal(
    <div
      ref={menuRef}
      role={role}
      aria-label={label}
      class={`fixed z-50 flex ${wide ? 'w-80' : 'w-60'} max-w-[calc(100vw-0.75rem)] flex-col rounded-2xl border border-line bg-surface p-1.5 shadow-lg ${
        place ? '' : 'invisible'
      }`}
      style={place ? { top: `${place.top}px`, right: `${place.right}px` } : { top: 0, right: 0 }}
    >
      {children}
    </div>,
    document.body,
  );
}
