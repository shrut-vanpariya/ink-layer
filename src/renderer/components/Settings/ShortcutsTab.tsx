import { useMemo, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';
import {
  EXCALIDRAW_NATIVE_SHORTCUTS,
  isReservedExcalidrawShortcut,
} from '@shared/excalidrawShortcuts';
import type { AppSettings, ShortcutRegistrationStatus } from '@shared/types';

interface ShortcutsTabProps {
  settings: AppSettings;
  shortcutStatus: ShortcutRegistrationStatus;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

function formatRecordedAccelerator(e: React.KeyboardEvent<HTMLInputElement>): string | null {
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
    return null;
  }

  const parts: string[] = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');

  let keyName = e.key;
  if (keyName === ' ') keyName = 'Space';
  else if (keyName.length === 1) keyName = keyName.toUpperCase();

  parts.push(keyName);
  return parts.join('+');
}

export function ShortcutsTab({
  settings,
  shortcutStatus,
  onUpdate,
}: ShortcutsTabProps) {
  const [shortcutFilter, setShortcutFilter] = useState('');
  const [shortcutError, setShortcutError] = useState<string | null>(null);
  const [capturingField, setCapturingField] = useState<
    'toggleMode' | 'toggleVisibility' | null
  >(null);

  const handleShortcutCapture = (
    field: 'toggleMode' | 'toggleVisibility',
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.key === 'Escape') {
      setCapturingField(null);
      setShortcutError(null);
      return;
    }

    const accel = formatRecordedAccelerator(e);
    if (!accel) return;

    if (isReservedExcalidrawShortcut(accel)) {
      setShortcutError(
        `"${accel}" is reserved by Excalidraw. Choose a non-conflicting key (e.g. F8, F9, Ctrl+Alt+D).`,
      );
      return;
    }

    const otherField = field === 'toggleMode' ? 'toggleVisibility' : 'toggleMode';
    if (settings.shortcuts[otherField].toUpperCase() === accel.toUpperCase()) {
      setShortcutError(`"${accel}" is already assigned to the other InkLayer action.`);
      return;
    }

    setShortcutError(null);
    setCapturingField(null);
    onUpdate({
      shortcuts: {
        ...settings.shortcuts,
        [field]: accel,
      },
    });
  };

  const filteredNativeShortcuts = useMemo(() => {
    const q = shortcutFilter.trim().toLowerCase();
    if (!q) return EXCALIDRAW_NATIVE_SHORTCUTS;
    return EXCALIDRAW_NATIVE_SHORTCUTS.filter(
      (item) =>
        item.action.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keys.some((k) => k.toLowerCase().includes(q)),
    );
  }, [shortcutFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ex-text-muted)]">
          InkLayer Global Shortcuts
        </h2>
        <p className="mb-3 text-xs text-[var(--ex-text-muted)]">
          System-wide shortcuts that work even in Click-Through mode. Excalidraw&apos;s
          native drawing keys cannot be overwritten.
        </p>

        {shortcutError && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-[var(--ex-danger)]/40 bg-[var(--ex-danger-bg)]/60 px-3 py-2 text-xs text-[var(--ex-danger-text)]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            {shortcutError}
          </div>
        )}

        <div className="ex-island space-y-2.5 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-[var(--ex-on-surface)]">
                Toggle Drawing / Click-Through Mode
              </div>
              <div className="text-xs text-[var(--ex-text-muted)]">
                Status:{' '}
                {shortcutStatus.toggleMode ? (
                  <span className="text-[#69db7c]">Registered</span>
                ) : (
                  <span className="text-[var(--ex-danger)]">Unavailable / Conflict</span>
                )}
              </div>
            </div>
            <input
              type="text"
              readOnly
              value={
                capturingField === 'toggleMode'
                  ? 'Press key combo...'
                  : settings.shortcuts.toggleMode
              }
              onFocus={() => setCapturingField('toggleMode')}
              onBlur={() => setCapturingField(null)}
              onKeyDown={(e) => handleShortcutCapture('toggleMode', e)}
              className="w-40 cursor-pointer rounded-md border border-[var(--ex-input-border)] bg-[var(--ex-input-bg)] px-3 py-1.5 text-center text-xs font-medium text-[var(--ex-primary)] focus:border-[var(--ex-primary)] focus:outline-none"
            />
          </div>

          <div className="h-px bg-[var(--ex-dialog-border)]" />

          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-[var(--ex-on-surface)]">
                Toggle Annotations Visibility
              </div>
              <div className="text-xs text-[var(--ex-text-muted)]">
                Status:{' '}
                {shortcutStatus.toggleVisibility ? (
                  <span className="text-[#69db7c]">Registered</span>
                ) : (
                  <span className="text-[var(--ex-danger)]">Unavailable / Conflict</span>
                )}
              </div>
            </div>
            <input
              type="text"
              readOnly
              value={
                capturingField === 'toggleVisibility'
                  ? 'Press key combo...'
                  : settings.shortcuts.toggleVisibility
              }
              onFocus={() => setCapturingField('toggleVisibility')}
              onBlur={() => setCapturingField(null)}
              onKeyDown={(e) => handleShortcutCapture('toggleVisibility', e)}
              className="w-40 cursor-pointer rounded-md border border-[var(--ex-input-border)] bg-[var(--ex-input-bg)] px-3 py-1.5 text-center text-xs font-medium text-[var(--ex-primary)] focus:border-[var(--ex-primary)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ex-text-muted)]">
              Native Excalidraw Shortcuts (v0.18.1)
            </h2>
            <p className="text-xs text-[var(--ex-text-muted)]">
              Handled natively by Excalidraw while Drawing Mode is active. Press{' '}
              <kbd className="ex-kbd">?</kbd> on the overlay anytime.
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ex-keybinding-color)]" />
            <input
              type="text"
              value={shortcutFilter}
              onChange={(e) => setShortcutFilter(e.target.value)}
              placeholder="Filter shortcuts..."
              className="rounded-lg border border-[var(--ex-input-border)] bg-[var(--ex-input-bg)] py-1.5 pl-8 pr-3 text-xs text-[var(--ex-on-surface)] placeholder:text-[var(--ex-keybinding-color)] focus:border-[var(--ex-primary)] focus:outline-none"
            />
          </div>
        </div>

        <div className="ex-island overflow-hidden">
          <div className="max-h-72 divide-y divide-[var(--ex-dialog-border)] overflow-y-auto">
            {filteredNativeShortcuts.map((item) => (
              <div
                key={`${item.category}-${item.action}`}
                className="flex items-center justify-between px-4 py-2 text-xs"
              >
                <div>
                  <span className="mr-2 rounded bg-[var(--ex-surface-mid)] px-1.5 py-0.5 text-[10px] text-[var(--ex-text-muted)]">
                    {item.category}
                  </span>
                  <span className="text-[var(--ex-on-surface)]">{item.action}</span>
                </div>
                <div className="flex items-center gap-1">
                  {item.keys.map((k) => (
                    <kbd key={k} className="ex-kbd">
                      {k}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
