import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { MenuEdge, MenuPlace } from '../model';
import { menuPlace } from '../utility/menu';

/**
 * A menu that floats beside the button that opened it, above everything else on the page. It is
 * placed once it has been drawn and can be measured, and closes on a press outside it, on
 * Escape, and when the page behind it scrolls or changes size, since it would then be left
 * pointing at nothing.
 */
export function useFloatingMenu(open: boolean, onClose: () => void, edge: MenuEdge = 'right') {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<MenuPlace | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current || !menuRef.current) {
      setPlace(null);

      return;
    }

    setPlace(
      menuPlace(
        { ...anchorRef.current.getBoundingClientRect().toJSON(), edge },
        { width: menuRef.current.offsetWidth, height: menuRef.current.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    );
    menuRef.current.querySelector<HTMLElement>('[role="menuitem"], input')?.focus();
  }, [open, edge]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const closeOnPressOutside = (event: PointerEvent) => {
      const pressed = event.target as Node;

      if (!menuRef.current?.contains(pressed) && !anchorRef.current?.contains(pressed)) {
        onClose();
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        anchorRef.current?.focus();
      }
    };
    const closeOnScroll = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('pointerdown', closeOnPressOutside);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('resize', onClose);

    return () => {
      document.removeEventListener('pointerdown', closeOnPressOutside);
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('resize', onClose);
    };
  }, [open, onClose]);

  return { anchorRef, menuRef, place };
}
