import { AlignCenter, AlignLeft, AlignRight, CornerDownRight, Spline, TrendingUp, X } from 'lucide-react';
import {
  BACKGROUND_COLOR_PRESETS,
  FILL_STYLE_PRESETS,
  HIGHLIGHTER_COLOR_PRESETS,
  PEN_COLOR_PRESETS,
  SLOPPINESS_PRESETS,
  STROKE_STYLE_PRESETS,
  STROKE_WIDTH_PRESETS,
} from '@shared/defaults';
import type {
  ArrowType,
  ExcalidrawToolId,
  FillStyle,
  OverlayCommand,
  RoughnessLevel,
  StrokeStyle,
  TextAlign,
} from '@shared/types';
import { ColorSwatchPicker } from '../ui/ColorSwatchPicker';
import { OptionButtonGroup } from '../ui/OptionButtonGroup';
import {
  FillCrossHatchIcon,
  FillHachureIcon,
  FillSolidIcon,
  SloppinessArchitectIcon,
  SloppinessArtistIcon,
  SloppinessCartoonistIcon,
  StrokeStyleDashedIcon,
  StrokeStyleDottedIcon,
  StrokeStyleSolidIcon,
  StrokeWidthBoldIcon,
  StrokeWidthExtraBoldIcon,
  StrokeWidthThinIcon,
} from './ExcalidrawIcons';

export interface StylePopoverProps {
  activeTool: ExcalidrawToolId;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: RoughnessLevel;
  fontFamily: number;
  fontSize: number;
  textAlign: TextAlign;
  arrowType: ArrowType;
  opacity: number;
  isHighlighterActive: boolean;
  onPickingNativeColor?: (picking: boolean) => void;
  onCommand: (cmd: OverlayCommand, focusAfter?: boolean) => void;
  onClose: () => void;
}

const FONT_FAMILY_OPTIONS = [
  { label: 'Hand', value: 5, title: 'Excalifont (Hand-drawn)' },
  { label: 'Normal', value: 6, title: 'Nunito (Normal)' },
  { label: 'Code', value: 3, title: 'Cascadia (Monospace)' },
] as const;

const FONT_SIZE_OPTIONS = [
  { label: 'S', value: 16, title: 'Small (16px)' },
  { label: 'M', value: 20, title: 'Medium (20px)' },
  { label: 'L', value: 28, title: 'Large (28px)' },
  { label: 'XL', value: 36, title: 'Extra large (36px)' },
] as const;

const FILL_OPTIONS = FILL_STYLE_PRESETS.map((p) => ({
  ...p,
  icon:
    p.value === 'hachure'
      ? FillHachureIcon
      : p.value === 'cross-hatch'
        ? FillCrossHatchIcon
        : FillSolidIcon,
}));

const STROKE_WIDTH_OPTIONS = STROKE_WIDTH_PRESETS.map((p) => ({
  ...p,
  icon:
    p.value === 1
      ? StrokeWidthThinIcon
      : p.value === 2
        ? StrokeWidthBoldIcon
        : StrokeWidthExtraBoldIcon,
}));

const STROKE_STYLE_OPTIONS = STROKE_STYLE_PRESETS.map((p) => ({
  ...p,
  icon:
    p.value === 'solid'
      ? StrokeStyleSolidIcon
      : p.value === 'dashed'
        ? StrokeStyleDashedIcon
        : StrokeStyleDottedIcon,
}));

const SLOPPINESS_OPTIONS = SLOPPINESS_PRESETS.map((p) => ({
  ...p,
  icon:
    p.value === 0
      ? SloppinessArchitectIcon
      : p.value === 1
        ? SloppinessArtistIcon
        : SloppinessCartoonistIcon,
}));

const ARROW_TYPE_OPTIONS = [
  { value: 'sharp' as const, label: 'Sharp', icon: TrendingUp },
  { value: 'round' as const, label: 'Curved', icon: Spline },
  { value: 'elbow' as const, label: 'Elbow', icon: CornerDownRight },
];

const TEXT_ALIGN_OPTIONS = [
  { value: 'left' as const, label: 'Left', icon: AlignLeft },
  { value: 'center' as const, label: 'Center', icon: AlignCenter },
  { value: 'right' as const, label: 'Right', icon: AlignRight },
];

const STROKE_COLOR_TOOLS = new Set<ExcalidrawToolId>([
  'selection',
  'rectangle',
  'diamond',
  'ellipse',
  'arrow',
  'line',
  'freedraw',
  'text',
]);

const BACKGROUND_TOOLS = new Set<ExcalidrawToolId>([
  'rectangle',
  'diamond',
  'ellipse',
  'line',
]);

const STROKE_WIDTH_TOOLS = new Set<ExcalidrawToolId>([
  'rectangle',
  'diamond',
  'ellipse',
  'freedraw',
  'arrow',
  'line',
]);

const SHAPE_STYLE_TOOLS = new Set<ExcalidrawToolId>([
  'rectangle',
  'diamond',
  'ellipse',
  'arrow',
  'line',
]);

export function StylePopover({
  activeTool,
  strokeColor,
  backgroundColor,
  fillStyle,
  strokeWidth,
  strokeStyle,
  roughness,
  fontFamily,
  fontSize,
  textAlign,
  arrowType,
  opacity,
  isHighlighterActive,
  onPickingNativeColor,
  onCommand,
  onClose,
}: StylePopoverProps) {
  const palette = isHighlighterActive ? HIGHLIGHTER_COLOR_PRESETS : PEN_COLOR_PRESETS;
  const showStrokeColor = STROKE_COLOR_TOOLS.has(activeTool);
  const showBackground =
    BACKGROUND_TOOLS.has(activeTool) || (activeTool === 'freedraw' && !isHighlighterActive);
  const showFillStyle =
    showBackground && backgroundColor.toLowerCase() !== 'transparent';
  const showStrokeWidth = STROKE_WIDTH_TOOLS.has(activeTool);
  const showStrokeStyleAndSloppiness = SHAPE_STYLE_TOOLS.has(activeTool);
  const showArrowType = activeTool === 'arrow';
  const showTextOptions = activeTool === 'text';

  const toolLabel = isHighlighterActive
    ? 'Highlighter'
    : activeTool === 'freedraw'
      ? 'Pen'
      : activeTool.charAt(0).toUpperCase() + activeTool.slice(1);

  return (
    <div
      style={{ touchAction: 'none' }}
      className="ex-island w-[256px] p-3 text-[var(--ex-on-surface)]"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[11px] font-medium text-[var(--ex-text-muted)]">
          {toolLabel} Options
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-[var(--ex-keybinding-color)] transition-colors hover:bg-[var(--ex-surface-high)] hover:text-[var(--ex-on-surface)]"
          aria-label="Close style panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {!showStrokeColor ? (
        <p className="py-1 text-xs text-[var(--ex-text-muted)]">
          No stroke or fill options for the {toolLabel.toLowerCase()} tool.
        </p>
      ) : (
        <>
          <div className="mb-3">
            <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">Stroke</div>
            <ColorSwatchPicker
              colors={palette}
              selectedColor={strokeColor}
              onSelect={(color) => onCommand({ type: 'set-stroke-color', color }, false)}
              allowCustomColor
              onPickingNativeColor={onPickingNativeColor}
            />
          </div>

          {showBackground && (
            <div className="mb-3">
              <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">
                Background
              </div>
              <ColorSwatchPicker
                colors={BACKGROUND_COLOR_PRESETS}
                selectedColor={backgroundColor}
                onSelect={(color) =>
                  onCommand({ type: 'set-background-color', color }, false)
                }
              />
            </div>
          )}

          {showFillStyle && (
            <div className="mb-3">
              <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">Fill</div>
              <OptionButtonGroup
                items={FILL_OPTIONS}
                selectedValue={fillStyle}
                onSelect={(value) =>
                  onCommand({ type: 'set-fill-style', fillStyle: value }, false)
                }
              />
            </div>
          )}

          {showStrokeWidth && (
            <div className="mb-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ex-on-surface)]">
                <span>Stroke width</span>
                <span className="text-[var(--ex-text-muted)]">
                  {strokeWidth}
                  {activeTool === 'freedraw'
                    ? ` (~${(strokeWidth * 4.25).toFixed(1)}px pen)`
                    : 'px'}
                </span>
              </div>
              <OptionButtonGroup
                items={STROKE_WIDTH_OPTIONS}
                selectedValue={strokeWidth}
                onSelect={(width) =>
                  onCommand({ type: 'set-stroke-width', width }, false)
                }
              />
              <input
                type="range"
                aria-label="Stroke width slider"
                min={0.25}
                max={12}
                step={0.25}
                value={Math.min(12, Math.max(0.25, strokeWidth))}
                onChange={(e) =>
                  onCommand(
                    { type: 'set-stroke-width', width: Number(e.target.value) },
                    false,
                  )
                }
                className="mt-2 h-1.5 w-full cursor-pointer accent-[var(--ex-primary)]"
              />
            </div>
          )}

          {showStrokeStyleAndSloppiness && (
            <>
              <div className="mb-3">
                <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">
                  Stroke style
                </div>
                <OptionButtonGroup
                  items={STROKE_STYLE_OPTIONS}
                  selectedValue={strokeStyle}
                  onSelect={(value) =>
                    onCommand({ type: 'set-stroke-style', strokeStyle: value }, false)
                  }
                />
              </div>

              <div className="mb-3">
                <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">
                  Sloppiness
                </div>
                <OptionButtonGroup
                  items={SLOPPINESS_OPTIONS}
                  selectedValue={roughness}
                  onSelect={(value) =>
                    onCommand({ type: 'set-roughness', roughness: value }, false)
                  }
                />
              </div>
            </>
          )}

          {showArrowType && (
            <div className="mb-3">
              <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">
                Arrow type
              </div>
              <OptionButtonGroup
                items={ARROW_TYPE_OPTIONS}
                selectedValue={arrowType}
                onSelect={(value) =>
                  onCommand({ type: 'set-arrow-type', arrowType: value }, false)
                }
              />
            </div>
          )}

          {showTextOptions && (
            <>
              <div className="mb-3">
                <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">
                  Font family
                </div>
                <OptionButtonGroup
                  items={FONT_FAMILY_OPTIONS}
                  selectedValue={fontFamily}
                  onSelect={(value) =>
                    onCommand({ type: 'set-font-family', fontFamily: value }, false)
                  }
                />
              </div>

              <div className="mb-3">
                <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">
                  Font size
                </div>
                <OptionButtonGroup
                  items={FONT_SIZE_OPTIONS}
                  selectedValue={fontSize}
                  columns={4}
                  onSelect={(value) =>
                    onCommand({ type: 'set-font-size', fontSize: value }, false)
                  }
                />
              </div>

              <div className="mb-3">
                <div className="mb-1.5 text-[11px] text-[var(--ex-on-surface)]">
                  Text align
                </div>
                <OptionButtonGroup
                  items={TEXT_ALIGN_OPTIONS}
                  selectedValue={textAlign}
                  onSelect={(value) =>
                    onCommand({ type: 'set-text-align', textAlign: value }, false)
                  }
                />
              </div>
            </>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--ex-on-surface)]">
              <span>Opacity</span>
              <span className="text-[var(--ex-text-muted)]">{opacity}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              step={5}
              value={opacity}
              onChange={(e) =>
                onCommand({ type: 'set-opacity', opacity: Number(e.target.value) }, false)
              }
              className="h-1.5 w-full cursor-pointer accent-[var(--ex-primary)]"
            />
          </div>
        </>
      )}
    </div>
  );
}
