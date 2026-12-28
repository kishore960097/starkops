import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  LogOut,
  Plus,
  Zap,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useLive } from '../context/LiveContext';
import { useServices } from '../hooks/useServices';
import { toggleMasterMonitorApi } from '../api/services';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { formatTime12h } from '../utils/formatTime';
import { formatLatency } from '../utils/formatDuration';

export function DashboardPage() {
  const { user, logout } = useAuth();
  const {
    services,
    activeIncidents,
    alerts,
    masterPaused,
    checkFrequency,
    setAddAppOpen,
    refreshAll,
    showToast,
  } = useLive();
  const { checkNow } = useServices();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const total = services.length;
    const online = services.filter((s) => s.status === 'healthy').length;
    const slow = services.filter((s) => s.status === 'degraded').length;
    const down = services.filter((s) => s.status === 'down').length;
    return { total, online, slow, down };
  }, [services]);

  const freqLabel =
    checkFrequency === 300 ? 'Every 5m' : checkFrequency === 60 ? 'Every 1m' : 'Every 30s';

  const handleToggleMaster = async (nextOn: boolean) => {
    try {
      await toggleMasterMonitorApi(!nextOn);
      await refreshAll();
      showToast(nextOn ? 'Monitoring resumed' : 'All monitoring paused', nextOn ? 'success' : 'warning');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to toggle monitor', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <AppLayout title="Home">
      {/* 4 Identical Fixed-Height KPI Cards (Start cleanly at 0) */}
      <section aria-label="Status overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        <GlassCard
          padding="md"
          onClick={() => navigate('/apps')}
          className="h-[124px] flex flex-col justify-between cursor-pointer hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-light-muted dark:text-dark-muted liquid-text">
              Total Apps
            </span>
            <Activity className="w-4 h-4 text-ruby-600 dark:text-ruby-400 shrink-0" />
          </div>
          <div className="tabular-nums text-[30px] font-extrabold leading-none text-light-ink dark:text-dark-ink liquid-text">
            {stats.total}
          </div>
          <div className="text-[11.5px] font-medium text-light-muted dark:text-dark-muted truncate">
            {stats.total === 0 ? 'No websites or APIs added' : 'Monitored endpoints'}
          </div>
        </GlassCard>

        <GlassCard
          padding="md"
          onClick={() => navigate('/apps')}
          className="h-[124px] flex flex-col justify-between cursor-pointer hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-light-muted dark:text-dark-muted liquid-text">
              Online
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="tabular-nums text-[30px] font-extrabold leading-none text-emerald-600 dark:text-emerald-400 liquid-text">
            {stats.online}
          </div>
          <div className="text-[11.5px] font-medium text-light-muted dark:text-dark-muted truncate">
            Returning healthy 2xx
          </div>
        </GlassCard>

        <GlassCard
          padding="md"
          onClick={() => navigate('/apps')}
          className="h-[124px] flex flex-col justify-between cursor-pointer hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-light-muted dark:text-dark-muted liquid-text">
              Slow
            </span>
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <div className="tabular-nums text-[30px] font-extrabold leading-none text-amber-600 dark:text-amber-400 liquid-text">
            {stats.slow}
          </div>
          <div className="text-[11.5px] font-medium text-light-muted dark:text-dark-muted truncate">
            High latency or 1st warning
          </div>
        </GlassCard>

        <GlassCard
          padding="md"
          onClick={() => navigate('/issues')}
          className="h-[124px] flex flex-col justify-between cursor-pointer hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-light-muted dark:text-dark-muted liquid-text">
              Down
            </span>
            <AlertTriangle className="w-4 h-4 text-[var(--status-down-text)] shrink-0" />
          </div>
          <div className="tabular-nums text-[30px] font-extrabold leading-none text-[var(--status-down-text)] liquid-text">
            {stats.down}
          </div>
          <div className="text-[11.5px] font-medium text-light-muted dark:text-dark-muted truncate">
            {activeIncidents.length > 0
              ? `${activeIncidents.length} active ${activeIncidents.length === 1 ? 'issue' : 'issues'}`
              : 'Zero outages detected'}
          </div>
        </GlassCard>
      </section>

      {/* Main Split: Your Apps + Right Companion Column */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
        {/* Left: Your Apps */}
        <GlassCard className="lg:col-span-7 flex flex-col gap-4 min-h-[360px]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                Your Apps
              </h2>
              <p className="text-[12px] text-light-muted dark:text-dark-muted">
                Live health & response status across your endpoints
              </p>
            </div>
            {services.length > 0 && (
              <Link
                to="/apps"
                className="silver-pill h-8 px-3 rounded-full inline-flex items-center gap-1 text-[12px] font-semibold text-ruby-600 dark:text-ruby-400 shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {services.length === 0 ? (
            <EmptyState
              useEmblem
              title="Ready for Live Monitoring"
              description="No apps added yet. Add your first website or API to start live monitoring."
              action={
                <Button variant="ruby" onClick={() => setAddAppOpen(true)}>
                  <Plus className="w-4 h-4" />
                  <span>Add Your First App</span>
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5 flex-1">
              {services.slice(0, 6).map((svc) => (
                <div
                  key={svc._id}
                  onClick={() => navigate(`/apps/${svc._id}`)}
                  className="bento-tile rounded-[18px] h-14 px-4 flex items-center justify-between gap-3 cursor-pointer hover:-translate-y-0.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-bold text-light-ink dark:text-dark-ink truncate liquid-text">
                      {svc.name}
                    </div>
                    <div className="text-[11.5px] font-mono text-light-muted dark:text-dark-muted truncate">
                      {svc.url}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="hidden sm:inline tabular-nums font-mono text-[12px] font-semibold text-light-ink dark:text-dark-ink">
                      {formatLatency(svc.lastLatencyMs, svc.status === 'down')}
                    </span>
                    <StatusBadge status={svc.status} />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void checkNow(svc._id);
                      }}
                      title="Check Now"
                      aria-label={`Check ${svc.name} now`}
                      className="w-8 h-8 rounded-full silver-pill flex items-center justify-center text-ruby-600 dark:text-ruby-400 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Right Companion Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Admin Identity + Quick Log Out */}
          <GlassCard padding="md" className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full ruby-pill flex items-center justify-center text-[14px] font-bold shrink-0">
                {(user?.name ?? 'K').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-light-ink dark:text-dark-ink truncate liquid-text">
                  {user?.name ?? 'Kishore'} · Admin
                </div>
                <div className="text-[11.5px] font-mono text-light-muted dark:text-dark-muted truncate">
                  {user?.email ?? 'admin@starkops'}
                </div>
              </div>
            </div>

            <Button variant="silver" size="sm" onClick={handleLogout}>
              <LogOut className="w-3.5 h-3.5 text-ruby-600 dark:text-ruby-400" />
              <span>Log Out</span>
            </Button>
          </GlassCard>

          {/* Quick Monitor Control */}
          <GlassCard padding="md" className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[14px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                Quick Monitor Control
              </div>
              <div className="text-[12px] text-light-muted dark:text-dark-muted mt-0.5 tabular-nums">
                {masterPaused ? 'All checks paused' : `Monitoring On · ${freqLabel}`}
              </div>
            </div>
            <ToggleSwitch
              checked={!masterPaused}
              onChange={(checked) => void handleToggleMaster(checked)}
              ariaLabel="Toggle global monitoring"
            />
          </GlassCard>

          {/* Recent Alerts & Issues */}
          <GlassCard padding="md" className="flex-1 flex flex-col gap-3 min-h-[180px]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-ruby-600 dark:text-ruby-400" />
                <h2 className="text-[14px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                  Recent Alerts &amp; Issues
                </h2>
              </div>
              {alerts.length > 0 && (
                <Link
                  to="/alerts"
                  className="text-[12px] font-semibold text-ruby-600 dark:text-ruby-400 hover:underline"
                >
                  All Alerts
                </Link>
              )}
            </div>

            {alerts.length === 0 && activeIncidents.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-1.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                <p className="text-[13px] font-semibold text-light-ink dark:text-dark-ink">
                  All clear — no alerts or issues yet.
                </p>
                <p className="text-[11.5px] text-light-muted dark:text-dark-muted">
                  Alerts appear automatically when an app slows down or goes down.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {activeIncidents.slice(0, 2).map((inc) => (
                  <Link
                    key={inc._id}
                    to={`/issues/${inc._id}`}
                    className="block rounded-[16px] bg-[var(--status-down-bg)] border border-rose-500/30 px-3.5 py-2.5 hover:opacity-90"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-[var(--status-down-text)] truncate">
                        {inc.serviceName} · {inc.code}
                      </span>
                      <span className="text-[11px] font-mono text-light-muted dark:text-dark-muted shrink-0 tabular-nums">
                        {formatTime12h(inc.startedAt)}
                      </span>
                    </div>
                    <div className="text-[12px] text-light-ink dark:text-dark-ink truncate mt-0.5">
                      {inc.title}
                    </div>
                  </Link>
                ))}

                {alerts.slice(0, 3).map((alert) => (
                  <Link
                    key={alert._id}
                    to={alert.incidentCode ? `/issues/${alert.incidentCode}` : '/alerts'}
                    className="block rounded-[16px] bento-tile px-3.5 py-2.5 hover:opacity-90"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-light-ink dark:text-dark-ink truncate">
                        {alert.title}
                      </span>
                      <span className="text-[11px] font-mono text-light-muted dark:text-dark-muted shrink-0 tabular-nums">
                        {formatTime12h(alert.createdAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </section>
    </AppLayout>
  );
}
