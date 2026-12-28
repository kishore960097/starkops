import type { HealthCheckRecord } from '../../types/service';
import { formatTime12h } from '../../utils/formatTime';

interface UptimeBarProps {
  checks: HealthCheckRecord[];
}

export function UptimeBar({ checks }: UptimeBarProps) {
  const segments = checks.slice(-24);

  if (segments.length === 0) {
    return (
      <div className="h-9 rounded-[14px] border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[12px] font-medium text-[var(--text-muted)]">
        No health checks recorded yet
      </div>
    );
  }

  const hasOutage = segments.some((s) => s.status === 'down');
  const hasSlow = segments.some((s) => s.status === 'degraded');

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1 h-8" aria-label="Recent check segments">
        {segments.map((chk) => {
          const bg =
            chk.status === 'down'
              ? 'var(--brand-solid)'
              : chk.status === 'degraded'
                ? 'var(--bar-warning-bg)'
                : 'var(--bar-healthy-bg)';

          return (
            <div
              key={chk._id}
              title={`${formatTime12h(chk.checkedAt)} · ${chk.status.toUpperCase()} · ${chk.latencyMs} ms`}
              style={{ backgroundColor: bg }}
              className="flex-1 h-full rounded-[6px] transition-opacity hover:opacity-85"
            />
          );
        })}
      </div>

      <div className="flex justify-between items-center font-mono text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
        <span>{formatTime12h(segments[0]?.checkedAt)}</span>
        <span
          className="px-2 py-0.5 rounded-full font-sans text-[11px] font-bold"
          style={{
            backgroundColor: hasOutage
              ? 'var(--status-down-bg)'
              : hasSlow
                ? 'var(--bar-warning-bg)'
                : 'var(--status-online-bg)',
            color: hasOutage
              ? 'var(--status-down-text)'
              : hasSlow
                ? 'var(--bar-warning-text)'
                : 'var(--status-online-text)',
          }}
        >
          {hasOutage
            ? `${formatTime12h(segments.find((s) => s.status === 'down')?.checkedAt)} (Outage)`
            : hasSlow
              ? 'Slow Warning'
              : 'Healthy'}
        </span>
        <span>{formatTime12h(segments[segments.length - 1]?.checkedAt)}</span>
      </div>
    </div>
  );
}
