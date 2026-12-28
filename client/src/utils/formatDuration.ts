export function formatDuration(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return '0 min';
  if (seconds < 60) return `${seconds} sec`;

  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;

  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
}

export function formatLatency(ms?: number | null, isDown?: boolean): string {
  if (isDown && (!ms || ms === 0)) return 'Timeout';
  if (ms === null || ms === undefined) return '—';
  return `${ms.toLocaleString('en-US')} ms`;
}
