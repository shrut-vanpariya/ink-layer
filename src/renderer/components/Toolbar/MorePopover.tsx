import type { ComponentType } from 'react';
import {
  Diamond,
  Download,
  FileDown,
  FileUp,
  Frame,
  Hand,
  HelpCircle,
  Keyboard,
  Lock,
  Minus,
  Monitor,
  Moon,
  Power,
  Settings,
  Sun,
  Unlock,
  X,
} from 'lucide-react';
import { CANVAS_BACKGROUND_PRESETS } from '@shared/defaults';
import type {
  ExcalidrawToolId,
  MonitorInfo,
  OverlayCommand,
  TargetDisplayPreference,
  ThemeMode,
} from '@shared/types';
import { ColorSwatchPicker } from '../ui/ColorSwatchPicker';
import { ExcalidrawLaserIcon } from './ExcalidrawIcons';

export interface MorePopoverProps {
  activeTool: ExcalidrawToolId;
  toolLocked: boolean;
  showZoomControls: boolean;
  theme: ThemeMode;
  canvasBackdropEnabled: boolean;
  canvasBackdropColor: string;
  displays?: ReadonlyArray<MonitorInfo>;
  targetDisplay?: TargetDisplayPreference;
  onSelectDisplay?: (target: TargetDisplayPreference) => void;
  onCommand: (cmd: OverlayCommand, focusAfter?: boolean) => void;
  onToggleZoomControls: () => void;
  onToggleTheme: () => void;
  onToggleCanvasBackdrop: () => void;
  onSelectCanvasBackdropColor: (color: string) => void;
  onImport: () => void;
  onOpenSettings: () => void;
  onHideToolbar: () => void;
  onQuit: () => void;
  onClose: () => void;
}

const EXTRA_TOOLS: Array<{
  id: ExcalidrawToolId;
  label: string;
  keyHint: string;
  shortcut: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: 'diamond', label: 'Diamond', keyHint: '3', shortcut: 'D / 3', icon: Diamond },
  { id: 'line', label: 'Line', keyHint: '6', shortcut: 'L / 6', icon: Minus },
  { id: 'frame', label: 'Frame', keyHint: 'F', shortcut: 'F', icon: Frame },
  { id: 'hand', label: 'Hand Pan', keyHint: 'H', shortcut: 'H', icon: Hand },
  { id: 'laser', label: 'Laser', keyHint: 'K', shortcut: 'K', icon: ExcalidrawLaserIcon },
];

export function MorePopover({
  activeTool,
  toolLocked,
  showZoomControls,
  theme,
  canvasBackdropEnabled,
  canvasBackdropColor,
  displays = [],
  targetDisplay = 'primary',
  onSelectDisplay,
  onCommand,
  onToggleZoomControls,
  onToggleTheme,
  onToggleCanvasBackdrop,
  onSelectCanvasBackdropColor,
  onImport,
  onOpenSettings,
  onHideToolbar,
  onQuit,
  onClose,
}: MorePopoverProps) {
  return (
    <div
      style={{ touchAction: 'none' }}
      className="ex-island w-[264px] p-2 text-[var(--ex-on-surface)]"
    >
      <div className="mb-1.5 flex items-center justify-between px-1.5 pt-0.5">
        <span className="text-[11px] font-medium text-[var(--ex-text-muted)]">
          More Tools & Actions
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-[var(--ex-keybinding-color)] transition-colors hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]"
          aria-label="Close menu"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Extra Excalidraw Tools */}
      <div className="mb-1.5 grid grid-cols-5 gap-1 px-1">
        {EXTRA_TOOLS.map(({ id, label, keyHint, shortcut, icon: Icon }) => {
          const active = activeTool === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onCommand({ type: 'set-tool', tool: id });
                onClose();
              }}
              title={`${label} (${shortcut})`}
              className={`relative flex h-9 flex-col items-center justify-center rounded-lg transition-colors ${
                active
                  ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                  : 'text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span
                className={`absolute bottom-0.5 right-1 text-[9px] leading-none ${
                  active
                    ? 'text-[var(--ex-on-primary-container)]'
                    : 'text-[var(--ex-keybinding-color)]'
                }`}
              >
                {keyHint}
              </span>
            </button>
          );
        })}
      </div>

      <div className="my-1.5 h-px bg-[var(--ex-border-variant)]/70" />

      <div className="flex flex-col gap-0.5 text-[13px]">
        <button
          type="button"
          onClick={() => {
            onCommand({ type: 'toggle-tool-lock' });
            onClose();
          }}
          className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <span className="flex items-center gap-2.5">
            {toolLocked ? (
              <Lock className="h-3.5 w-3.5 text-[var(--ex-primary)]" />
            ) : (
              <Unlock className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
            )}
            Keep selected tool active
          </span>
          <kbd className="ex-kbd">Q</kbd>
        </button>

        <button
          type="button"
          onClick={() => {
            onCommand({ type: 'toggle-help-dialog' });
            onClose();
          }}
          className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <span className="flex items-center gap-2.5">
            <Keyboard className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
            Keyboard shortcuts
          </span>
          <kbd className="ex-kbd">?</kbd>
        </button>

        <div className="my-1 h-px bg-[var(--ex-border-variant)]/70" />

        <button
          type="button"
          onClick={() => {
            onCommand({ type: 'request-export-png' }, false);
            onClose();
          }}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <Download className="h-3.5 w-3.5 text-[var(--ex-primary)]" />
          Export Transparent PNG
        </button>

        <button
          type="button"
          onClick={() => {
            onCommand({ type: 'request-export-excalidraw' }, false);
            onClose();
          }}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <FileDown className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
          Save .excalidraw Scene
        </button>

        <button
          type="button"
          onClick={() => {
            onImport();
            onClose();
          }}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <FileUp className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
          Import .excalidraw Scene
        </button>

        <div className="my-1 h-px bg-[var(--ex-border-variant)]/70" />

        <button
          type="button"
          onClick={() => {
            onToggleZoomControls();
            onClose();
          }}
          className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <span>Show Zoom &amp; Minimap</span>
          <span className="text-[11px] text-[var(--ex-primary)]">
            {showZoomControls ? 'On' : 'Off'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[var(--ex-primary)]" />
            )}
            Theme
          </span>
          <span className="text-[11px] capitalize text-[var(--ex-primary)]">
            {theme}
          </span>
        </button>

        <div className="rounded-md px-2.5 py-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[var(--ex-on-surface)]">Canvas background</span>
            <button
              type="button"
              onClick={onToggleCanvasBackdrop}
              aria-label="Toggle canvas background"
              className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors ${
                canvasBackdropEnabled
                  ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                  : 'bg-[var(--ex-surface-mid)] text-[var(--ex-text-muted)] hover:text-[var(--ex-on-surface)]'
              }`}
            >
              {canvasBackdropEnabled ? 'On' : 'Off'}
            </button>
          </div>
          {canvasBackdropEnabled && (
            <div className="mt-2">
              <ColorSwatchPicker
                colors={CANVAS_BACKGROUND_PRESETS}
                selectedColor={canvasBackdropColor}
                size="xs"
                onSelect={onSelectCanvasBackdropColor}
              />
            </div>
          )}
        </div>

        {displays.length > 1 && onSelectDisplay && (
          <div className="rounded-md px-2.5 py-1.5">
            <div className="mb-1.5 flex items-center gap-2 text-[var(--ex-on-surface)]">
              <Monitor className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
              <span>Display</span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => onSelectDisplay('primary')}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  targetDisplay === 'primary'
                    ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                    : 'bg-[var(--ex-surface-mid)] text-[var(--ex-text-muted)] hover:text-[var(--ex-on-surface)]'
                }`}
              >
                Main
              </button>
              {displays.map((d, index) => (
                <button
                  key={d.id}
                  type="button"
                  title={`Display ${index + 1}${d.isPrimary ? ' (Main)' : ''} · ${d.bounds.width}×${d.bounds.height}`}
                  onClick={() => onSelectDisplay(d.id)}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    targetDisplay === d.id
                      ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                      : 'bg-[var(--ex-surface-mid)] text-[var(--ex-text-muted)] hover:text-[var(--ex-on-surface)]'
                  }`}
                >
                  Display {index + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onClose();
          }}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]"
        >
          <Settings className="h-3.5 w-3.5 text-[var(--ex-text-muted)]" />
          Settings
        </button>

        <button
          type="button"
          onClick={() => {
            onHideToolbar();
            onClose();
          }}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Hide Toolbar
        </button>

        <button
          type="button"
          onClick={onQuit}
          className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[var(--ex-danger)] hover:bg-[var(--ex-danger-bg)]/70"
        >
          <Power className="h-3.5 w-3.5" />
          Exit InkLayer
        </button>
      </div>
    </div>
  );
}
