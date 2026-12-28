import type { ServiceStatus } from '../types/service';

export const SERVICE_STATUS_META: Record<
  ServiceStatus,
  { label: string; dotClass: string; pillClass: string; borderClass: string }
> = {
  healthy: {
    label: 'Online',
    dotClass: 'bg-emerald-500',
    pillClass:
      'bg-[var(--status-online-bg)] text-[var(--status-online-text)] border border-emerald-500/30',
    borderClass: 'border-emerald-500/30',
  },
  degraded: {
    label: 'Slow',
    dotClass: 'bg-amber-500',
    pillClass:
      'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border border-amber-500/35',
    borderClass: 'border-amber-500/35',
  },
  down: {
    label: 'DOWN',
    dotClass: 'bg-[#E11D48] animate-pulse',
    pillClass:
      'bg-[var(--status-down-bg)] text-[var(--status-down-text)] border border-rose-500/35 animate-pulse',
    borderClass: 'border-rose-500/45',
  },
  paused: {
    label: 'Paused',
    dotClass: 'bg-[var(--icon-muted)]',
    pillClass:
      'bg-[var(--status-paused-bg)] text-[var(--status-paused-text)] border border-[var(--border-subtle)]',
    borderClass: 'border-[var(--border-subtle)]',
  },
};

export type SimplifiedIssueStage = 'open' | 'working' | 'resolved';

export const ISSUE_STEPS: Array<{ key: SimplifiedIssueStage; label: string }> = [
  { key: 'open', label: 'Open' },
  { key: 'working', label: 'Working' },
  { key: 'resolved', label: 'Fixed' },
];

export function normalizeIssueStep(status: string): SimplifiedIssueStage {
  if (status === 'resolved') return 'resolved';
  if (status === 'working' || status === 'investigating' || status === 'identified') {
    return 'working';
  }
  return 'open';
}
