import type { AppSettings, MonitorInfo } from '@shared/types';
import { SwitchControl } from '../ui/SwitchControl';

interface GeneralTabProps {
  settings: AppSettings;
  displays: ReadonlyArray<MonitorInfo>;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

export function GeneralTab({ settings, displays, onUpdate }: GeneralTabProps) {
  return (
    <div className="space-y-3">
      <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ex-text-muted)]">
        Launch & Behavior
      </h2>

      <ToggleRow
        label="Start with Windows"
        description="Launch InkLayer automatically when you sign into Windows 11."
        checked={settings.startWithWindows}
        onChange={(v) => onUpdate({ startWithWindows: v })}
      />
      <ToggleRow
        label="Show floating toolbar on launch"
        description="Keep the compact annotation toolbar visible on startup."
        checked={settings.showToolbarOnLaunch}
        onChange={(v) => onUpdate({ showToolbarOnLaunch: v })}
      />
      <ToggleRow
        label="Start in Drawing Mode"
        description="Start ready to annotate immediately; uncheck to launch in Click-Through mode."
        checked={settings.startInDrawingMode}
        onChange={(v) => onUpdate({ startInDrawingMode: v })}
      />
      <ToggleRow
        label="Restore previous drawing on restart"
        description="Automatically reload your last autosaved annotations when InkLayer opens."
        checked={settings.restorePreviousDrawing}
        onChange={(v) => onUpdate({ restorePreviousDrawing: v })}
      />
      <ToggleRow
        label="Remember toolbar position"
        description="Save where you dragged the floating toolbar across sessions."
        checked={settings.rememberToolbarPosition}
        onChange={(v) => onUpdate({ rememberToolbarPosition: v })}
      />

      <div className="ex-island flex items-center justify-between gap-4 p-4">
        <div>
          <div className="text-sm font-medium text-[var(--ex-on-surface)]">
            Floating toolbar layout
          </div>
          <div className="text-xs text-[var(--ex-text-muted)]">
            Display the floating Excalidraw-style toolbar horizontally or vertically.
          </div>
        </div>
        <div className="flex rounded-lg bg-[var(--ex-surface-mid)] p-0.5">
          {(['horizontal', 'vertical'] as const).map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => onUpdate({ toolbarOrientation: layout })}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                settings.toolbarOrientation === layout
                  ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                  : 'text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]'
              }`}
            >
              {layout}
            </button>
          ))}
        </div>
      </div>

      <div className="ex-island flex items-center justify-between gap-4 p-4">
        <div>
          <div className="text-sm font-medium text-[var(--ex-on-surface)]">Theme</div>
          <div className="text-xs text-[var(--ex-text-muted)]">
            Switch Excalidraw and InkLayer floating controls between dark and light theme.
          </div>
        </div>
        <div className="flex rounded-lg bg-[var(--ex-surface-mid)] p-0.5">
          {(['dark', 'light'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onUpdate({ theme: t })}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                settings.theme === t
                  ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                  : 'text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="ex-island flex flex-wrap items-center justify-between gap-4 p-4">
        <div>
          <div className="text-sm font-medium text-[var(--ex-on-surface)]">
            Target Display
          </div>
          <div className="text-xs text-[var(--ex-text-muted)]">
            Choose which monitor the transparent overlay and floating toolbar cover.
          </div>
        </div>
        <div className="flex flex-wrap rounded-lg bg-[var(--ex-surface-mid)] p-0.5">
          <button
            type="button"
            onClick={() => onUpdate({ targetDisplay: 'primary' })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              settings.targetDisplay === 'primary'
                ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                : 'text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]'
            }`}
          >
            Primary (Auto)
          </button>
          {displays.map((d, index) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onUpdate({ targetDisplay: d.id })}
              title={`${d.bounds.width}×${d.bounds.height} (${Math.round(d.scaleFactor * 100)}% scale)`}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                settings.targetDisplay === d.id
                  ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                  : 'text-[var(--ex-text-muted)] hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]'
              }`}
            >
              Display {index + 1}
              {d.isPrimary ? ' (Main)' : ''} · {d.bounds.width}×{d.bounds.height}
            </button>
          ))}
        </div>
      </div>

      <ToggleRow
        label="Show Zoom & Minimap bar"
        description="Show the Excalidraw-style zoom % pill and toggleable minimap button in Drawing mode."
        checked={settings.showZoomControls}
        onChange={(v) => onUpdate({ showZoomControls: v })}
      />
      <ToggleRow
        label="Pen-only mode (Stylus palm rejection)"
        description="Ignore finger touch and mouse input on the canvas when drawing with a stylus or pen tablet."
        checked={settings.penOnlyMode}
        onChange={(v) => onUpdate({ penOnlyMode: v })}
      />
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <label className="ex-island flex cursor-pointer items-center justify-between gap-4 p-4 transition-colors hover:border-[var(--ex-border-variant)]">
      <div>
        <div className="text-sm font-medium text-[var(--ex-on-surface)]">{label}</div>
        <div className="text-xs text-[var(--ex-text-muted)]">{description}</div>
      </div>
      <SwitchControl checked={checked} onChange={onChange} />
    </label>
  );
}
