import { useState } from 'react';
import { Plus, RefreshCw, Zap } from 'lucide-react';
import { useLive } from '../../context/LiveContext';
import { checkServiceNowApi } from '../../api/services';
import { cn } from '../../utils/cn';

export function BottomDock() {
  const { services, setAddAppOpen, refreshAll, showToast } = useLive();
  const [checkingAll, setCheckingAll] = useState(false);

  const handleCheckAll = async () => {
    const active = services.filter((s) => !s.isPaused);
    if (active.length === 0) {
      showToast('Add an app first to run a live check', 'info');
      return;
    }
    setCheckingAll(true);
    try {
      await Promise.allSettled(active.map((s) => checkServiceNowApi(s._id)));
      await refreshAll();
      showToast(`Checked ${active.length} active ${active.length === 1 ? 'app' : 'apps'}`, 'success');
    } finally {
      setCheckingAll(false);
    }
  };

  return (
    <div className="hidden md:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
      <div
        className="rounded-full px-3 py-2 flex items-center gap-2 shadow-2xl border"
        style={{
          backgroundColor: 'var(--bg-dock)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <button
          type="button"
          onClick={() => setAddAppOpen(true)}
          className="ruby-pill h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
          <span>Add App</span>
        </button>

        <button
          type="button"
          disabled={checkingAll}
          onClick={() => void handleCheckAll()}
          className="silver-pill h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          <Zap className={cn('w-3.5 h-3.5 text-[var(--brand-solid)]', checkingAll && 'animate-pulse')} />
          <span>{checkingAll ? 'Checking…' : 'Check All'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            void refreshAll();
            showToast('Dashboard refreshed', 'info');
          }}
          className="silver-pill h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-semibold whitespace-nowrap cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
}
