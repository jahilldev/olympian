import { useCallback, useState } from 'preact/hooks';
import { useFloatingMenu } from '../../hooks/use-floating-menu';
import { CheckOption } from '../CheckOption';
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
          <div class="rounded-lg p-2.5 transition-colors hover:bg-raised">
            <CheckOption
              title="Approve everything in this chat"
              description="Tools and services run without asking."
              checked={approvesUnasked}
              onToggle={onToggleApprovesUnasked}
            />
          </div>
        </FloatingMenu>
      )}
    </>
  );
}
