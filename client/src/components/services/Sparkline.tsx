import type { HealthCheckRecord } from '../../types/service';

export function Sparkline({ checks }: { checks: HealthCheckRecord[] }) {
  const pts = checks.slice(-16);
  if (pts.length < 2) {
    return (
      <div className="w-20 h-6 rounded-full bg-[var(--bg-button-secondary)] border border-[var(--border-subtle)]" />
    );
  }

  const max = Math.max(...pts.map((p) => p.latencyMs), 100);
  const coords = pts
    .map((p, i) => {
      const x = (i / (pts.length - 1)) * 80;
      const y = 22 - Math.min(20, (p.latencyMs / max) * 18);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const hasDown = pts.some((p) => p.status === 'down');
  const hasSlow = pts.some((p) => p.status === 'degraded');
  const stroke = hasDown ? '#E11D48' : hasSlow ? '#F59E0B' : '#10B981';

  return (
    <svg width="80" height="24" viewBox="0 0 80 24" aria-hidden="true" className="shrink-0">
      <polyline fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" points={coords} />
    </svg>
  );
}
