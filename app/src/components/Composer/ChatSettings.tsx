import { useCallback, useState } from 'preact/hooks';
import { useFloatingMenu } from '../../hooks/use-floating-menu';
import { FloatingMenu } from '../FloatingMenu';
import { Icon } from '../Icon';

interface ChatSettingsProps {
  /** Whether this chat approves what the assistant asks to do by itself. */
  approvesUnasked: boolean;
  onToggleApprovesUnasked: () => void;
}

/** The settings of one chat, behind a button in the composer. */
export function ChatSettings({ approvesUnasked, onToggleApprovesUnasked }: ChatSettingsProps) {
  const [open, setOpen] = useState(false);
  const menu = useFloatingMenu(
    open,
    useCallback(() => setOpen(false), []),
    'left',
  );

  return (
    <>
      <button
        ref={menu.anchorRef}
        type="button"
        class={`focus-ring grid size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-raised ${
          approvesUnasked ? 'text-accent' : 'text-muted hover:text-ink'
        }`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={approvesUnasked ? 'Chat settings: approves everything' : 'Chat settings'}
        onClick={() => setOpen(!open)}
      >
        <Icon name="settings" class="size-[18px]" />
      </button>
      {open && (
        <FloatingMenu
          menuRef={menu.menuRef}
          place={menu.place}
          role="dialog"
          label="Chat settings"
          wide
        >
          <label class="flex cursor-pointer items-start gap-2.5 rounded-lg p-2.5 transition-colors hover:bg-raised">
            <input
              type="checkbox"
              class="mt-0.5 size-4 shrink-0 accent-accent"
              checked={approvesUnasked}
              onChange={onToggleApprovesUnasked}
            />
            <span class="flex flex-col gap-1">
              <span class="text-sm font-medium">Approve everything in this chat</span>
              <span class="text-xs text-muted">Tools and services run without asking.</span>
            </span>
          </label>
        </FloatingMenu>
      )}
    </>
  );
}
