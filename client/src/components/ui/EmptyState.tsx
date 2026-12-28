import React from 'react';
import { BrandEmblem } from './BrandEmblem';

export function EmptyState({
  icon,
  useEmblem = false,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  useEmblem?: boolean;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex-1 rounded-[22px] border border-dashed border-[var(--border-strong)] p-8 flex flex-col items-center justify-center text-center gap-3.5 min-h-[240px]">
      {useEmblem ? (
        <div className="relative flex items-center justify-center w-28 h-28">
          <span className="absolute inset-0 rounded-full border border-ruby-500/15" />
          <span className="absolute inset-3 rounded-full border border-ruby-500/25" />
          <BrandEmblem size="lg" />
        </div>
      ) : icon ? (
        <div className="w-12 h-12 rounded-full silver-pill flex items-center justify-center text-ruby-600 dark:text-ruby-400">
          {icon}
        </div>
      ) : null}

      <div className="space-y-1">
        <div className="text-[16px] font-bold text-light-ink dark:text-dark-ink liquid-text">
          {title}
        </div>
        <p className="text-[13px] text-light-muted dark:text-dark-muted max-w-sm leading-relaxed">
          {description}
        </p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
