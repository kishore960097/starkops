import { useLive } from '../../context/LiveContext';
import { cn } from '../../utils/cn';

export function Toast() {
  const { toast } = useLive();
  if (!toast) return null;

  const toneStyle =
    toast.tone === 'error'
      ? 'bg-[#9F1239] text-white border-[#BE123C]'
      : toast.tone === 'success'
        ? 'bg-[#047857] text-white border-emerald-500/50'
        : toast.tone === 'warning'
          ? 'bg-[#F59E0B] text-[#1F1300] border-amber-400/60'
          : 'bento-tile text-[var(--text-primary)]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full border text-[13px] font-semibold shadow-2xl transition-all',
        toneStyle
      )}
    >
      {toast.text}
    </div>
  );
}
