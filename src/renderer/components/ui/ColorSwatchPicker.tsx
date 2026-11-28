const TRANSPARENT_CHECKERBOARD_STYLE = {
  backgroundImage:
    'linear-gradient(45deg, #3d3d3d 25%, transparent 25%), linear-gradient(-45deg, #3d3d3d 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #3d3d3d 75%), linear-gradient(-45deg, transparent 75%, #3d3d3d 75%)',
  backgroundSize: '8px 8px',
  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
} as const;

interface ColorSwatchPickerProps {
  colors: ReadonlyArray<string>;
  selectedColor: string;
  onSelect: (color: string) => void;
  size?: 'xs' | 'sm' | 'md';
  allowCustomColor?: boolean;
  customColorLabel?: string;
  onPickingNativeColor?: (picking: boolean) => void;
}

const SIZE_CLASSES: Record<NonNullable<ColorSwatchPickerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-7 w-7',
};

/** Shared color swatch grid supporting preset chips, transparent fills, and native color picker trigger. */
export function ColorSwatchPicker({
  colors,
  selectedColor,
  onSelect,
  size = 'sm',
  allowCustomColor = false,
  customColorLabel = 'Custom stroke color',
  onPickingNativeColor,
}: ColorSwatchPickerProps) {
  const dimClass = SIZE_CLASSES[size];
  const normalizedSelected = selectedColor.toLowerCase();

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {colors.map((color) => {
        const isTransparent = color.toLowerCase() === 'transparent';
        const active = normalizedSelected === color.toLowerCase();
        return (
          <button
            key={color}
            type="button"
            onClick={() => onSelect(color)}
            className={`${dimClass} rounded-[4px] border transition-transform hover:scale-105 ${
              isTransparent ? '' : 'ex-swatch'
            } ${
              active
                ? 'border-[var(--ex-primary)] ring-2 ring-[var(--ex-primary)]/45'
                : 'border-[var(--ex-border-variant)]'
            }`}
            style={
              isTransparent
                ? TRANSPARENT_CHECKERBOARD_STYLE
                : { backgroundColor: color }
            }
            title={isTransparent ? 'Transparent fill' : color}
          />
        );
      })}
      {allowCustomColor && (
        <label
          className={`relative flex ${dimClass} cursor-pointer items-center justify-center rounded-[4px] border border-dashed border-[var(--ex-border-outline)] text-[11px] text-[var(--ex-text-muted)] hover:border-[var(--ex-primary)] hover:text-[var(--ex-on-surface)]`}
          title={customColorLabel}
          onPointerDown={() => onPickingNativeColor?.(true)}
        >
          +
          <input
            type="color"
            aria-label={customColorLabel}
            value={
              selectedColor.startsWith('#') && selectedColor.length === 7
                ? selectedColor
                : '#1e1e1e'
            }
            onChange={(e) => onSelect(e.target.value)}
            onBlur={() => onPickingNativeColor?.(false)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      )}
    </div>
  );
}
