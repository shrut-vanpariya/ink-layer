import type { ComponentType } from 'react';

export interface OptionButtonItem<T extends string | number> {
  value: T;
  label: string;
  title?: string;
  icon?: ComponentType<{ className?: string }>;
}

interface OptionButtonGroupProps<T extends string | number> {
  items: ReadonlyArray<OptionButtonItem<T>>;
  selectedValue: T;
  onSelect: (value: T) => void;
  columns?: 3 | 4;
  orientation?: 'grid' | 'stack';
  buttonHeightClass?: string;
}

/** Reusable button selector for style presets (fill, stroke style, roughness, font, alignment). */
export function OptionButtonGroup<T extends string | number>({
  items,
  selectedValue,
  onSelect,
  columns = 3,
  orientation = 'grid',
  buttonHeightClass = 'h-8',
}: OptionButtonGroupProps<T>) {
  const layoutClass =
    orientation === 'stack'
      ? 'flex flex-col gap-1.5'
      : columns === 4
        ? 'grid grid-cols-4 gap-1.5'
        : 'grid grid-cols-3 gap-1.5';

  return (
    <div className={layoutClass}>
      {items.map((item) => {
        const active = selectedValue === item.value;
        const Icon = item.icon;
        return (
          <button
            key={String(item.value)}
            type="button"
            title={item.title ?? item.label}
            aria-label={item.label}
            onClick={() => onSelect(item.value)}
            className={`flex items-center ${
              orientation === 'stack' ? 'justify-start px-3 py-1.5 text-left text-xs' : `${buttonHeightClass} justify-center text-[11px]`
            } rounded-md font-medium transition-colors ${
              active
                ? 'bg-[var(--ex-primary-container)] text-[var(--ex-on-primary-container)]'
                : 'bg-[var(--ex-surface-mid)] text-[var(--ex-on-surface)] hover:bg-[var(--ex-surface-high)]'
            }`}
          >
            {Icon ? <Icon className="h-4 w-4" /> : item.label}
          </button>
        );
      })}
    </div>
  );
}
