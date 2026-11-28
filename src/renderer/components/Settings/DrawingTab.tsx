import {
  BACKGROUND_COLOR_PRESETS,
  CANVAS_BACKGROUND_PRESETS,
  FILL_STYLE_PRESETS,
  HIGHLIGHTER_COLOR_PRESETS,
  PEN_COLOR_PRESETS,
  SLOPPINESS_PRESETS,
  STROKE_STYLE_PRESETS,
  STROKE_WIDTH_PRESETS,
} from '@shared/defaults';
import type { AppSettings } from '@shared/types';
import { ColorSwatchPicker } from '../ui/ColorSwatchPicker';
import { OptionButtonGroup } from '../ui/OptionButtonGroup';
import { SwitchControl } from '../ui/SwitchControl';

interface DrawingTabProps {
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

export function DrawingTab({ settings, onUpdate }: DrawingTabProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--ex-text-muted)]">
          Default Pen & Highlighter
        </h2>

        <div className="ex-island space-y-4 p-4">
          <div>
            <div className="mb-2 text-xs font-medium text-[var(--ex-on-surface)]">
              Default Pen Color
            </div>
            <ColorSwatchPicker
              colors={PEN_COLOR_PRESETS}
              selectedColor={settings.defaultPenColor}
              size="md"
              onSelect={(color) => onUpdate({ defaultPenColor: color })}
            />
          </div>

          <div>
            <div className="mb-2 text-xs font-medium text-[var(--ex-on-surface)]">
              Default Background Color
            </div>
            <ColorSwatchPicker
              colors={BACKGROUND_COLOR_PRESETS}
              selectedColor={settings.defaultBackgroundColor}
              size="md"
              onSelect={(color) => onUpdate({ defaultBackgroundColor: color })}
            />
          </div>

          <div>
            <div className="mb-2 text-xs font-medium text-[var(--ex-on-surface)]">
              Default Highlighter Color
            </div>
            <ColorSwatchPicker
              colors={HIGHLIGHTER_COLOR_PRESETS}
              selectedColor={settings.defaultHighlighterColor}
              size="md"
              onSelect={(color) => onUpdate({ defaultHighlighterColor: color })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--ex-on-surface)]">
                <span>Default Stroke Width</span>
                <span className="text-[var(--ex-text-muted)]">
                  {settings.defaultStrokeWidth} (~
                  {(settings.defaultStrokeWidth * 4.25).toFixed(1)}px pen)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {STROKE_WIDTH_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => onUpdate({ defaultStrokeWidth: p.value })}
                    className={`rounded-md px-2 py-1.5 text-xs transition-colors ${
                      settings.defaultStrokeWidth === p.value
                        ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                        : 'bg-[var(--ex-surface-mid)] text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <input
                type="range"
                aria-label="Default stroke width slider"
                min={0.25}
                max={12}
                step={0.25}
                value={Math.min(12, Math.max(0.25, settings.defaultStrokeWidth))}
                onChange={(e) =>
                  onUpdate({ defaultStrokeWidth: Number(e.target.value) })
                }
                className="mt-2.5 w-full cursor-pointer accent-[var(--ex-primary)]"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--ex-on-surface)]">
                <span>Highlighter Thickness</span>
                <span className="text-[var(--ex-text-muted)]">
                  {settings.highlighterStrokeWidth} (~
                  {(settings.highlighterStrokeWidth * 4.25).toFixed(1)}px)
                </span>
              </div>
              <input
                type="range"
                aria-label="Highlighter thickness slider"
                min={1}
                max={24}
                step={0.5}
                value={settings.highlighterStrokeWidth}
                onChange={(e) =>
                  onUpdate({ highlighterStrokeWidth: Number(e.target.value) })
                }
                className="mt-2 w-full cursor-pointer accent-[var(--ex-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="mb-2 text-xs font-medium text-[var(--ex-on-surface)]">
                Fill Style
              </div>
              <OptionButtonGroup
                items={FILL_STYLE_PRESETS}
                selectedValue={settings.defaultFillStyle}
                orientation="stack"
                onSelect={(value) => onUpdate({ defaultFillStyle: value })}
              />
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-[var(--ex-on-surface)]">
                Stroke Style
              </div>
              <OptionButtonGroup
                items={STROKE_STYLE_PRESETS}
                selectedValue={settings.defaultStrokeStyle}
                orientation="stack"
                onSelect={(value) => onUpdate({ defaultStrokeStyle: value })}
              />
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-[var(--ex-on-surface)]">
                Sloppiness
              </div>
              <OptionButtonGroup
                items={SLOPPINESS_PRESETS}
                selectedValue={settings.defaultRoughness}
                orientation="stack"
                onSelect={(value) => onUpdate({ defaultRoughness: value })}
              />
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--ex-text-muted)]">
          Canvas Background (Optional Whiteboard Mode)
        </h2>
        <div className="ex-island space-y-3 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[var(--ex-on-surface)]">
                Enable canvas background fill
              </div>
              <div className="text-xs text-[var(--ex-text-muted)]">
                Off by default so your live desktop remains transparent underneath. Turn on for a solid whiteboard backdrop.
              </div>
            </div>
            <SwitchControl
              ariaLabel="Enable canvas background fill"
              checked={settings.canvasBackdropEnabled}
              onChange={(checked) => onUpdate({ canvasBackdropEnabled: checked })}
            />
          </div>

          {settings.canvasBackdropEnabled && (
            <div>
              <div className="mb-2 text-xs font-medium text-[var(--ex-on-surface)]">
                Canvas Color (Excalidraw Defaults)
              </div>
              <ColorSwatchPicker
                colors={CANVAS_BACKGROUND_PRESETS}
                selectedColor={settings.canvasBackdropColor}
                size="md"
                onSelect={(color) => onUpdate({ canvasBackdropColor: color })}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
