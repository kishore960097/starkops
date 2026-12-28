import { AlertTriangle } from 'lucide-react';
import { SERVICE_STATUS_META } from '../../constants/status';
import type { ServiceStatus } from '../../types/service';
import { cn } from '../../utils/cn';

interface StatusBadgeProps {
  status: ServiceStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const meta = SERVICE_STATUS_META[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0',
        meta.pillClass,
        className
      )}
    >
      {status === 'down' ? (
        <AlertTriangle className="w-3 h-3 text-current shrink-0" strokeWidth={2.5} />
      ) : (
        <span className={cn('w-2 h-2 rounded-full shrink-0', meta.dotClass)} />
      )}
      <span>{meta.label}</span>
    </span>
  );
}
