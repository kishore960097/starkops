import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Edit3,
  Pause,
  Play,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppLayout } from '../layouts/AppLayout';
import {
  checkServiceNowApi,
  deleteServiceApi,
  getServiceDetailApi,
  updateServiceApi,
} from '../api/services';
import { useLive } from '../context/LiveContext';
import { useTheme } from '../context/ThemeContext';
import type { HealthCheckRecord, MonitoredService } from '../types/service';
import type { Incident } from '../types/incident';
import { GlassCard } from '../components/ui/GlassCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';
import { UptimeBar } from '../components/services/UptimeBar';
import { AddAppDrawer } from '../components/services/AddAppDrawer';
import { formatDateTime12h, formatTime12h } from '../utils/formatTime';
import { formatLatency } from '../utils/formatDuration';

interface ResponseTimeTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ value?: number }>;
}

function ResponseTimeTooltip({ active, label, payload }: ResponseTimeTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const val = payload[0]?.value;

  return (
    <div
      className="rounded-[14px] px-3.5 py-2.5 min-w-[140px]"
      style={{
        backgroundColor: 'var(--tooltip-bg)',
        border: '1px solid var(--tooltip-border)',
        boxShadow: 'var(--tooltip-shadow)',
      }}
    >
      <div
        className="font-mono text-[11.5px] font-semibold tabular-nums"
        style={{ color: 'var(--tooltip-title)' }}
      >
        {label}
      </div>
      <div
        className="font-mono text-[13px] font-bold tabular-nums mt-1 flex items-center justify-between gap-3"
        style={{ color: 'var(--tooltip-text)' }}
      >
        <span>latencyMs :</span>
        <span style={{ color: 'var(--chart-line)' }}>{val ?? 0} ms</span>
      </div>
    </div>
  );
}

export function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { refreshAll, showToast } = useLive();

  const [service, setService] = useState<MonitoredService | null>(null);
  const [checks, setChecks] = useState<HealthCheckRecord[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getServiceDetailApi(id);
      setService(data.service);
      setChecks(data.checks);
      setIncidents(data.incidents);
    } catch {
      showToast('App not found', 'error');
      navigate('/apps', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleCheckNow = async () => {
    if (!service) return;
    setChecking(true);
    try {
      await checkServiceNowApi(service._id);
      await Promise.all([loadDetail(), refreshAll()]);
      showToast('Health check completed', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Check failed', 'error');
    } finally {
      setChecking(false);
    }
  };

  const handleTogglePause = async () => {
    if (!service) return;
    try {
      const updated = await updateServiceApi(service._id, { isPaused: !service.isPaused });
      setService(updated);
      await refreshAll();
      showToast(
        updated.isPaused ? 'Monitoring paused' : 'Monitoring resumed',
        updated.isPaused ? 'warning' : 'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update monitoring', 'error');
    }
  };

  const handleDelete = async () => {
    if (!service) return;
    try {
      await deleteServiceApi(service._id);
      await refreshAll();
      showToast(`Deleted ${service.name}`, 'info');
      navigate('/apps', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const chartData = checks
    .slice()
    .reverse()
    .map((chk) => ({
      time: formatTime12h(chk.checkedAt),
      latencyMs: chk.latencyMs,
    }));

  return (
    <AppLayout title={service ? service.name : 'App Details'}>
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/apps"
          className="silver-pill h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-light-ink dark:text-dark-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My Apps</span>
        </Link>
      </div>

      {loading || !service ? (
        <GlassCard className="py-12 text-center text-[13px] text-light-muted dark:text-dark-muted">
          Loading app details…
        </GlassCard>
      ) : (
        <>
          {/* Header Control Card */}
          <GlassCard className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[20px] font-extrabold text-light-ink dark:text-dark-ink truncate liquid-text">
                  {service.name}
                </h2>
                <StatusBadge status={service.status} />
              </div>
              <div className="font-mono text-[12.5px] text-light-muted dark:text-dark-muted truncate">
                {service.url}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[12px] text-light-muted dark:text-dark-muted tabular-nums pt-1">
                <span>
                  Response Time:{' '}
                  <strong className="text-light-ink dark:text-dark-ink">
                    {formatLatency(service.lastLatencyMs, service.status === 'down')}
                  </strong>
                </span>
                <span>
                  Uptime (24h):{' '}
                  <strong className="text-light-ink dark:text-dark-ink">
                    {service.lastCheckedAt ? `${service.uptime24h.toFixed(1)}%` : '—'}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Last Check:{' '}
                  {service.lastCheckedAt ? formatDateTime12h(service.lastCheckedAt) : 'Not checked yet'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button variant="ruby" disabled={checking} onClick={() => void handleCheckNow()}>
                <Zap className="w-3.5 h-3.5" />
                <span>{checking ? 'Checking…' : 'Check Now'}</span>
              </Button>
              <Button variant="silver" onClick={() => void handleTogglePause()}>
                {service.isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </>
                )}
              </Button>
              <Button variant="silver" onClick={() => setEditOpen(true)}>
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </Button>
              {confirmDelete ? (
                <Button variant="danger" onClick={() => void handleDelete()}>
                  Confirm Delete
                </Button>
              ) : (
                <Button variant="silver" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="w-3.5 h-3.5 text-[var(--status-down-text)]" />
                  <span>Delete</span>
                </Button>
              )}
            </div>
          </GlassCard>

          {/* Response Time Chart + Segments */}
          <GlassCard className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                Response Time
              </h3>
              <span className="text-[11.5px] font-mono text-light-muted dark:text-dark-muted tabular-nums">
                Every {service.intervalSeconds}s
              </span>
            </div>

            {chartData.length === 0 ? (
              <div className="h-44 rounded-[20px] border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[13px] text-[var(--text-muted)]">
                Run Check Now or wait for the next interval to plot live response times.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart key={theme} data={chartData}>
                    <defs>
                      <linearGradient id="rubyArea" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={theme === 'dark' ? '#F43F5E' : '#D61946'}
                          stopOpacity={theme === 'dark' ? 0.28 : 0.22}
                        />
                        <stop
                          offset="95%"
                          stopColor={theme === 'dark' ? '#F43F5E' : '#D61946'}
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={theme === 'dark' ? 'rgba(255, 200, 215, 0.12)' : 'rgba(120, 24, 48, 0.12)'}
                    />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11, fill: theme === 'dark' ? '#D4B4BC' : '#5A2E3A' }}
                      axisLine={{
                        stroke: theme === 'dark' ? 'rgba(255, 200, 215, 0.14)' : 'rgba(120, 24, 48, 0.14)',
                      }}
                      tickLine={{
                        stroke: theme === 'dark' ? 'rgba(255, 200, 215, 0.14)' : 'rgba(120, 24, 48, 0.14)',
                      }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: theme === 'dark' ? '#D4B4BC' : '#5A2E3A' }}
                      axisLine={{
                        stroke: theme === 'dark' ? 'rgba(255, 200, 215, 0.14)' : 'rgba(120, 24, 48, 0.14)',
                      }}
                      tickLine={{
                        stroke: theme === 'dark' ? 'rgba(255, 200, 215, 0.14)' : 'rgba(120, 24, 48, 0.14)',
                      }}
                      unit=" ms"
                      width={72}
                    />
                    <Tooltip
                      cursor={{
                        stroke: theme === 'dark' ? 'rgba(255, 200, 215, 0.35)' : 'rgba(120, 24, 48, 0.35)',
                        strokeWidth: 1.5,
                      }}
                      content={<ResponseTimeTooltip />}
                    />
                    <Area
                      type="monotone"
                      dataKey="latencyMs"
                      stroke={theme === 'dark' ? '#F43F5E' : '#D61946'}
                      strokeWidth={2.5}
                      fill="url(#rubyArea)"
                      activeDot={{
                        r: 5,
                        fill: theme === 'dark' ? '#F43F5E' : '#D61946',
                        stroke: '#FFFFFF',
                        strokeWidth: 2,
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            <UptimeBar checks={checks} />
          </GlassCard>

          {/* Recent Checks & Linked Issues */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <GlassCard className="lg:col-span-7 space-y-3">
              <h3 className="text-[15px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                Recent Check History
              </h3>
              {checks.length === 0 ? (
                <p className="text-[13px] text-light-muted dark:text-dark-muted py-4">
                  No checks recorded yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {checks.slice(0, 15).map((chk) => (
                    <div
                      key={chk._id}
                      className="rounded-[14px] bento-tile px-3.5 py-2.5 flex items-center justify-between gap-3 text-[12.5px] tabular-nums"
                    >
                      <span className="font-mono text-light-muted dark:text-dark-muted">
                        {formatDateTime12h(chk.checkedAt)}
                      </span>
                      <span className="font-mono font-semibold text-light-ink dark:text-dark-ink">
                        {chk.statusCode ?? 'ERR'}
                      </span>
                      <span className="font-mono font-bold text-light-ink dark:text-dark-ink">
                        {formatLatency(chk.latencyMs, chk.status === 'down')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            <GlassCard className="lg:col-span-5 space-y-3">
              <h3 className="text-[15px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                Linked Issues
              </h3>
              {incidents.length === 0 ? (
                <p className="text-[13px] text-light-muted dark:text-dark-muted py-4">
                  No issues recorded for this app.
                </p>
              ) : (
                <div className="space-y-2">
                  {incidents.map((inc) => (
                    <Link
                      key={inc._id}
                      to={`/issues/${inc._id}`}
                      className="block rounded-[16px] bento-tile px-3.5 py-2.5 hover:opacity-90"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-bold text-ruby-600 dark:text-ruby-400">
                          {inc.code}
                        </span>
                        <span className="text-[11px] font-mono text-light-muted dark:text-dark-muted tabular-nums">
                          {formatDateTime12h(inc.startedAt)}
                        </span>
                      </div>
                      <div className="text-[12.5px] font-semibold text-light-ink dark:text-dark-ink truncate mt-0.5">
                        {inc.title}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>

          <AddAppDrawer
            openOverride={editOpen}
            onCloseOverride={() => setEditOpen(false)}
            editingService={service}
            onSaved={(updated) => setService(updated)}
          />
        </>
      )}
    </AppLayout>
  );
}
