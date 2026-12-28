import React from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ruby' | 'silver' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-10 px-4 text-[13px]',
  lg: 'h-11 px-6 text-[14px]',
};

export function Button({
  variant = 'ruby',
  size = 'md',
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const variantClass =
    variant === 'ruby'
      ? 'ruby-pill font-semibold'
      : variant === 'silver'
        ? 'silver-pill font-semibold text-light-ink dark:text-dark-ink'
        : variant === 'danger'
          ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white font-semibold border border-[#B91C1C]/50 shadow-sm'
          : 'bg-transparent hover:bg-black/5 dark:hover:bg-white/10 font-medium text-light-ink dark:text-dark-ink';

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all',
        SIZE_MAP[size],
        variantClass,
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
