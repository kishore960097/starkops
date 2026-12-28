export function formatTime12h(input?: string | Date | null): string {
  if (!input) return '--:--';
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '--:--';

  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateTime12h(input?: string | Date | null): string {
  if (!input) return '--';
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '--';

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = formatTime12h(date);
  if (isToday) return time;

  const dayStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${dayStr}, ${time}`;
}
