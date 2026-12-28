import { cn } from '../../utils/cn';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  size?: 'sm' | 'md';
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  size = 'md',
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      data-checked={checked ? 'true' : 'false'}
      onClick={() => onChange(!checked)}
      className={cn(
        'prismatic-switch relative inline-flex items-center rounded-full p-0.5 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'w-11 h-6' : 'w-14 h-7.5'
      )}
    >
      <span
        className={cn(
          'rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.22)] transition-transform duration-200',
          size === 'sm' ? 'w-4.5 h-4.5' : 'w-6 h-6',
          checked
            ? size === 'sm'
              ? 'translate-x-5'
              : 'translate-x-6.5'
            : 'translate-x-0.5'
        )}
      />
    </button>
  );
}
