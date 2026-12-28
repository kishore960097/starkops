import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useIncidents } from '../hooks/useIncidents';
import { GlassCard } from '../components/ui/GlassCard';
import { EmptyState } from '../components/ui/EmptyState';
import { normalizeIssueStep } from '../constants/status';
import { formatDateTime12h } from '../utils/formatTime';
import { formatDuration } from '../utils/formatDuration';
import { cn } from '../utils/cn';

type IssueFilter = 'all' | 'open' | 'working' | 'resolved';

const FILTER_TABS: Array<{ key: IssueFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'working', label: 'Working' },
  { key: 'resolved', label: 'Fixed' },
];

export function IncidentsPage() {
  const { incidents, loading } = useIncidents();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<IssueFilter>('all');

  const filtered = useMemo(() => {
    return incidents.filter((inc) => {
      if (filter === 'all') return true;
      return normalizeIssueStep(inc.status) === filter;
    });
  }, [incidents, filter]);

  return (
    <AppLayout title="Issues">
      <div className="flex flex-wrap items-center gap-1.5">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={cn(
              'h-9 px-3.5 rounded-full text-[12.5px] font-semibold cursor-pointer transition-all',
              filter === tab.key
                ? 'ruby-pill text-white'
                : 'silver-pill text-light-muted dark:text-dark-muted hover:text-light-ink dark:hover:text-dark-ink'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <GlassCard className="py-12 text-center text-[13px] text-light-muted dark:text-dark-muted">
          Loading issues…
        </GlassCard>
      ) : incidents.length === 0 ? (
        <GlassCard className="flex-1 flex flex-col">
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />}
            title="All clear — no issues recorded yet."
            description="Issues are created automatically when a monitored app fails 2 checks in a row."
          />
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard className="flex-1 flex flex-col">
          <EmptyState
            title="No issues in this view"
            description="Switch filters to inspect open, active, or fixed issues."
          />
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((inc) => {
            const stage = normalizeIssueStep(inc.status);
            const pillClass =
              stage === 'resolved'
                ? 'bg-[var(--status-online-bg)] text-[var(--status-online-text)] border-emerald-500/30'
                : stage === 'working'
                  ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-amber-500/35'
                  : 'bg-[var(--status-down-bg)] text-[var(--status-down-text)] border-rose-500/35';

            return (
              <GlassCard
                key={inc._id}
                padding="md"
                onClick={() => navigate(`/issues/${inc._id}`)}
                className="rounded-[22px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:-translate-y-0.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-bold text-ruby-600 dark:text-ruby-400">
                      {inc.code}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border',
                        pillClass
                      )}
                    >
                      {stage === 'open' && <AlertTriangle className="w-3 h-3" />}
                      {stage === 'resolved' ? 'Fixed' : stage === 'working' ? 'Working' : 'Open'}
                    </span>
                    <span className="text-[12px] font-semibold text-light-muted dark:text-dark-muted">
                      {inc.serviceName}
                    </span>
                  </div>
                  <div className="text-[14px] font-bold text-light-ink dark:text-dark-ink truncate liquid-text">
                    {inc.title}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-[12px] text-light-muted dark:text-dark-muted tabular-nums shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDateTime12h(inc.startedAt)}
                  </span>
                  {inc.downtimeSeconds > 0 && (
                    <span className="font-semibold text-light-ink dark:text-dark-ink">
                      {formatDuration(inc.downtimeSeconds)}
                    </span>
                  )}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
