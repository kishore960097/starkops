import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Pause, Play, Plus, Search, Trash2, Zap } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useServices } from '../hooks/useServices';
import { useLive } from '../context/LiveContext';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Sparkline } from '../components/services/Sparkline';
import { formatTime12h } from '../utils/formatTime';
import { formatLatency } from '../utils/formatDuration';
import { cn } from '../utils/cn';

type StatusFilter = 'all' | 'healthy' | 'degraded' | 'down' | 'paused';

const FILTERS: Array<{ key: StatusFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'healthy', label: 'Online' },
  { key: 'degraded', label: 'Slow' },
  { key: 'down', label: 'Down' },
  { key: 'paused', label: 'Paused' },
];

export function ServicesPage() {
  const { services, togglePause, checkNow, removeService } = useServices();
  const { setAddAppOpen } = useLive();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((svc) => {
      if (filter !== 'all' && svc.status !== filter) return false;
      if (q && !svc.name.toLowerCase().includes(q) && !svc.url.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [services, filter, search]);

  return (
    <AppLayout title="My Apps">
      {/* Filter Pills + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={cn(
                'h-9 px-3.5 rounded-full text-[12.5px] font-semibold cursor-pointer transition-all',
                filter === item.key
                  ? 'ruby-pill text-white'
                  : 'silver-pill text-light-muted dark:text-dark-muted hover:text-light-ink dark:hover:text-dark-ink'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by app name or URL…"
            className="w-full h-10 pl-10 pr-4 rounded-full bento-tile text-[13px] text-light-ink dark:text-dark-ink focus:outline-none focus:ring-2 focus:ring-ruby-500/40"
          />
        </div>
      </div>

      {/* Apps List or Fresh Empty State */}
      {services.length === 0 ? (
        <GlassCard className="flex-1 flex flex-col">
          <EmptyState
            icon={<LayoutGrid className="w-5 h-5" />}
            title="No Apps Monitored Yet"
            description="Add your website, REST API, or microservice health endpoint to monitor uptime and latency live."
            action={
              <Button variant="ruby" onClick={() => setAddAppOpen(true)}>
                <Plus className="w-4 h-4" />
                <span>Add App</span>
              </Button>
            }
          />
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard className="flex-1 flex flex-col">
          <EmptyState
            title="No matching apps"
            description="No apps match your current filter or search query."
            action={
              <Button
                variant="silver"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
              >
                Clear Filters
              </Button>
            }
          />
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((svc) => (
            <GlassCard
              key={svc._id}
              padding="none"
              onClick={() => navigate(`/apps/${svc._id}`)}
              className="px-4 sm:px-5 h-[72px] rounded-[22px] flex items-center justify-between gap-3 cursor-pointer hover:-translate-y-0.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[14px] font-bold text-light-ink dark:text-dark-ink truncate liquid-text">
                    {svc.name}
                  </span>
                  <StatusBadge status={svc.status} />
                </div>
                <div className="text-[11.5px] font-mono text-light-muted dark:text-dark-muted truncate mt-0.5">
                  {svc.url}
                </div>
              </div>

              <div className="hidden lg:block">
                <Sparkline checks={[]} />
              </div>

              <div className="hidden sm:flex flex-col items-end shrink-0 tabular-nums">
                <span className="font-mono text-[13px] font-bold text-light-ink dark:text-dark-ink">
                  {formatLatency(svc.lastLatencyMs, svc.status === 'down')}
                </span>
                <span className="text-[11px] text-light-muted dark:text-dark-muted">
                  {svc.lastCheckedAt ? formatTime12h(svc.lastCheckedAt) : 'Not checked'}
                </span>
              </div>

              <div
                className="flex items-center gap-1.5 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => void checkNow(svc._id)}
                  title="Check Now"
                  aria-label={`Check ${svc.name} now`}
                  className="w-8 h-8 rounded-full silver-pill flex items-center justify-center text-ruby-600 dark:text-ruby-400 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => void togglePause(svc)}
                  title={svc.isPaused ? 'Resume Monitoring' : 'Pause Monitoring'}
                  aria-label={svc.isPaused ? `Resume ${svc.name}` : `Pause ${svc.name}`}
                  className="w-8 h-8 rounded-full silver-pill flex items-center justify-center text-light-ink dark:text-dark-ink cursor-pointer"
                >
                  {svc.isPaused ? (
                    <Play className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                </button>

                {confirmDeleteId === svc._id ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      void removeService(svc._id);
                      setConfirmDeleteId(null);
                    }}
                  >
                    Confirm
                  </Button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(svc._id)}
                    title="Delete App"
                    aria-label={`Delete ${svc.name}`}
                    className="w-8 h-8 rounded-full silver-pill flex items-center justify-center text-[var(--icon-muted)] hover:text-[var(--status-down-text)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
