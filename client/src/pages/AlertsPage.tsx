import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, Check, CheckCheck, Clock } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useAlerts } from '../hooks/useAlerts';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDateTime12h } from '../utils/formatTime';
import { cn } from '../utils/cn';

type AlertFilter = 'all' | 'unread' | 'critical' | 'warning' | 'recovered';

const ALERT_TABS: Array<{ key: AlertFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'critical', label: 'Down' },
  { key: 'warning', label: 'Slow' },
  { key: 'recovered', label: 'Online' },
];

export function AlertsPage() {
  const { alerts, unreadAlertsCount, markRead, markAllRead } = useAlerts();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<AlertFilter>('all');

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (filter === 'all') return true;
      if (filter === 'unread') return !a.isRead;
      return a.severity === filter;
    });
  }, [alerts, filter]);

  return (
    <AppLayout title="Alerts">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {ALERT_TABS.map((tab) => (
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

        {unreadAlertsCount > 0 && (
          <Button variant="silver" size="sm" onClick={() => void markAllRead()}>
            <CheckCheck className="w-4 h-4 text-ruby-600 dark:text-ruby-400" />
            <span>Mark All Read</span>
          </Button>
        )}
      </div>

      {alerts.length === 0 ? (
        <GlassCard className="flex-1 flex flex-col">
          <EmptyState
            icon={<Bell className="w-5 h-5" />}
            title="No alerts yet."
            description="You'll see alerts here when an app slows down, goes down, or recovers."
          />
        </GlassCard>
      ) : filtered.length === 0 ? (
        <GlassCard className="flex-1 flex flex-col">
          <EmptyState
            title="No matching alerts"
            description="Try another filter tab to review earlier notifications."
          />
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((alert) => {
            const badgeStyle =
              alert.severity === 'critical'
                ? 'bg-[var(--status-down-bg)] text-[var(--status-down-text)] border border-rose-500/30'
                : alert.severity === 'warning'
                  ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border border-amber-500/30'
                  : 'bg-[var(--status-online-bg)] text-[var(--status-online-text)] border border-emerald-500/30';

            const badgeLabel =
              alert.severity === 'critical'
                ? 'DOWN'
                : alert.severity === 'warning'
                  ? 'Slow'
                  : 'Back Online';

            return (
              <GlassCard
                key={alert._id}
                padding="md"
                onClick={() => {
                  if (!alert.isRead) void markRead(alert._id);
                  if (alert.incidentId) {
                    navigate(`/issues/${alert.incidentId}`);
                  } else if (alert.incidentCode) {
                    navigate(`/issues/${alert.incidentCode}`);
                  }
                }}
                className={cn(
                  'rounded-[22px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:-translate-y-0.5',
                  !alert.isRead && 'border-ruby-500/35'
                )}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!alert.isRead && (
                      <span className="w-2 h-2 rounded-full bg-ruby-600 shrink-0" />
                    )}
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold',
                        badgeStyle
                      )}
                    >
                      {alert.severity === 'critical' && <AlertTriangle className="w-3 h-3" />}
                      {badgeLabel}
                    </span>
                    <span className="text-[12px] font-semibold text-light-muted dark:text-dark-muted">
                      {alert.serviceName}
                    </span>
                  </div>
                  <div className="text-[14px] font-bold text-light-ink dark:text-dark-ink truncate liquid-text">
                    {alert.title}
                  </div>
                  <p className="text-[12.5px] text-light-muted dark:text-dark-muted truncate">
                    {alert.message}
                  </p>
                </div>

                <div
                  className="flex items-center gap-3 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="font-mono text-[11.5px] text-light-muted dark:text-dark-muted inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDateTime12h(alert.createdAt)}
                  </span>

                  {!alert.isRead && (
                    <Button
                      variant="silver"
                      size="sm"
                      onClick={() => void markRead(alert._id)}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Read</span>
                    </Button>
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
