import React from 'react';
import { cn } from '../../utils/cn';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'spatial' | 'bento';
  caustic?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PAD_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export function GlassCard({
  variant = 'bento',
  caustic = true,
  padding = 'lg',
  className,
  children,
  ...rest
}: GlassCardProps) {
  return (
    <div
      className={cn(
        variant === 'spatial' ? 'spatial-frame rounded-[34px]' : 'bento-tile rounded-[26px]',
        caustic && 'liquid-caustic',
        PAD_MAP[padding],
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
