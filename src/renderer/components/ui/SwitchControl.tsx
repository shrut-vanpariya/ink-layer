interface SwitchControlProps {
  checked: boolean;
  ariaLabel?: string;
  onChange: (next: boolean) => void;
}

/** Accessible pill switch matching InkLayer / Excalidraw accent tokens. */
export function SwitchControl({
  checked,
  ariaLabel,
  onChange,
}: SwitchControlProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={ariaLabel}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[var(--ex-primary-brand)]' : 'bg-[var(--ex-surface-high)]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
