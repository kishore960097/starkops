import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useLive } from '../../context/LiveContext';
import { formatTime12h } from '../../utils/formatTime';

export function AlertsMenu() {
  const { alerts, unreadAlertsCount } = useLive();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const preview = alerts.slice(0, 4);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Alerts"
        className="silver-pill relative inline-flex items-center justify-center w-9 h-9 rounded-full text-light-ink dark:text-dark-ink cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadAlertsCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-amber-500 text-[#1F1300] text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm">
            {unreadAlertsCount > 9 ? '9+' : unreadAlertsCount}
          </span>
        )}
      </button>

      {open && (
        <div className="bento-tile absolute right-0 top-12 z-50 w-80 rounded-[24px] p-4 shadow-2xl flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[14px] font-bold text-light-ink dark:text-dark-ink liquid-text">
              Recent Alerts
            </span>
            <Link
              to="/alerts"
              onClick={() => setOpen(false)}
              className="text-[12px] font-semibold text-ruby-600 dark:text-ruby-400 hover:underline"
            >
              View All
            </Link>
          </div>

          {preview.length === 0 ? (
            <div className="py-5 text-center text-[13px] text-light-muted dark:text-dark-muted">
              All clear — no alerts yet.
            </div>
          ) : (
            preview.map((alert) => {
              const target = alert.incidentCode ? `/issues/${alert.incidentCode}` : '/alerts';
              const toneClass =
                alert.severity === 'critical'
                  ? 'bg-[var(--status-down-bg)] text-[var(--status-down-text)] border border-rose-500/30'
                  : alert.severity === 'warning'
                    ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border border-amber-500/30'
                    : 'bg-[var(--status-online-bg)] text-[var(--status-online-text)] border border-emerald-500/30';

              return (
                <Link
                  key={alert._id}
                  to={target}
                  onClick={() => setOpen(false)}
                  className={`p-3 rounded-[16px] text-[12px] transition-opacity hover:opacity-90 ${toneClass}`}
                >
                  <div className="font-semibold truncate">{alert.title}</div>
                  <div className="font-mono text-[11px] tabular-nums mt-0.5 text-[var(--text-muted)]">
                    {formatTime12h(alert.createdAt)} · {alert.severity}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
