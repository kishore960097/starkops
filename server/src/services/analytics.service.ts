import { Service } from '../models/service.model.js';
import { HealthCheck } from '../models/healthCheck.model.js';
import { Incident } from '../models/incident.model.js';

export async function getAnalyticsSummary(range: string = '24H') {
  const now = Date.now();
  const windowMs =
    range === '1H'
      ? 60 * 60 * 1000
      : range === '7D'
        ? 7 * 24 * 60 * 60 * 1000
        : range === '30D'
          ? 30 * 24 * 60 * 60 * 1000
          : 24 * 60 * 60 * 1000;

  const since = new Date(now - windowMs);

  const [services, checks, incidents] = await Promise.all([
    Service.find().lean(),
    HealthCheck.find({ checkedAt: { $gte: since } }).sort({ checkedAt: 1 }).lean(),
    Incident.find().sort({ startedAt: -1 }).lean(),
  ]);

  const upChecks = checks.filter((c) => c.isUp).length;
  const overallUptime =
    checks.length > 0 ? Number(((upChecks / checks.length) * 100).toFixed(2)) : null;

  const latencies = checks.map((c) => c.latencyMs).sort((a, b) => a - b);
  const avgLatencyMs =
    latencies.length > 0
      ? Math.round(latencies.reduce((sum, v) => sum + v, 0) / latencies.length)
      : null;

  const percentile = (p: number): number | null => {
    if (latencies.length === 0) return null;
    const idx = Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length));
    return latencies[idx];
  };

  const resolvedIncidents = incidents.filter((i) => i.status === 'resolved');
  const mttrMinutes =
    resolvedIncidents.length > 0
      ? Math.max(
          1,
          Math.round(
            resolvedIncidents.reduce((sum, i) => sum + (i.downtimeSeconds || 60), 0) /
              resolvedIncidents.length /
              60
          )
        )
      : null;

  const bucketCount = 12;
  const step = Math.max(1, Math.floor(checks.length / bucketCount));
  const latencySeries: Array<{
    timestamp: string;
    latencyMs: number;
    status: string;
  }> = [];

  if (checks.length > 0) {
    for (let i = 0; i < checks.length; i += step) {
      const slice = checks.slice(i, i + step);
      const maxLat = Math.max(...slice.map((s) => s.latencyMs));
      const hasDown = slice.some((s) => s.status === 'down');
      const hasDeg = slice.some((s) => s.status === 'degraded');
      latencySeries.push({
        timestamp: slice[slice.length - 1].checkedAt.toISOString(),
        latencyMs: maxLat,
        status: hasDown ? 'down' : hasDeg ? 'degraded' : 'healthy',
      });
    }
  }

  const failureMap = new Map<string, { name: string; count: number; status: string }>();
  for (const svc of services) {
    failureMap.set(String(svc._id), { name: svc.name, count: 0, status: svc.status });
  }
  for (const check of checks) {
    if (!check.isUp || check.status === 'degraded') {
      const entry = failureMap.get(String(check.serviceId));
      if (entry) entry.count += 1;
    }
  }
  const topFailing = Array.from(failureMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const trends: Array<{ label: string; count: number; hasCritical: boolean }> = [];
  for (let d = 6; d >= 0; d--) {
    const dayDate = new Date(now - d * 24 * 60 * 60 * 1000);
    const dayStart = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const dayIncidents = incidents.filter(
      (inc) => inc.startedAt >= dayStart && inc.startedAt < dayEnd
    );
    trends.push({
      label: d === 0 ? 'Today' : dayNames[dayStart.getDay()],
      count: dayIncidents.length,
      hasCritical: dayIncidents.some((i) => i.severity === 'critical'),
    });
  }

  return {
    range,
    overallUptime,
    avgLatencyMs,
    mttrMinutes,
    totalIncidents: incidents.length,
    activeIncidents: incidents.filter((i) => i.status !== 'resolved').length,
    resolvedIncidents: resolvedIncidents.length,
    percentiles: {
      p50: percentile(50),
      p95: percentile(95),
      p99: percentile(99),
    },
    latencySeries,
    topFailing,
    trends,
  };
}
