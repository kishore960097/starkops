import { Link } from 'react-router-dom';
import { Plus, Settings } from 'lucide-react';
import { useLive } from '../../context/LiveContext';
import { ThemeSwitch } from './ThemeSwitch';
import { AlertsMenu } from './AlertsMenu';
import { BrandEmblem } from '../ui/BrandEmblem';

interface TopBarProps {
  title: string;
}

export function TopBar({ title }: TopBarProps) {
  const { services, socketConnected, masterPaused, setAddAppOpen } = useLive();

  return (
    <header className="bento-tile liquid-caustic h-16 px-4 sm:px-5 rounded-full flex items-center justify-between gap-3 shrink-0">
      {/* Left: Mobile Emblem + Title + Status Pill */}
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/" className="md:hidden shrink-0">
          <BrandEmblem size="sm" />
        </Link>
        <h1 className="text-[17px] sm:text-[18px] font-bold tracking-tight text-[var(--text-primary)] truncate">
          {title}
        </h1>
        <span
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-bold whitespace-nowrap tabular-nums border"
          style={{
            backgroundColor: masterPaused
              ? 'var(--status-warning-bg)'
              : socketConnected
                ? 'var(--status-online-bg)'
                : 'var(--status-paused-bg)',
            color: masterPaused
              ? 'var(--status-warning-text)'
              : socketConnected
                ? 'var(--status-online-text)'
                : 'var(--status-paused-text)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              masterPaused
                ? 'bg-amber-500'
                : socketConnected
                  ? 'bg-emerald-500'
                  : 'bg-[var(--icon-muted)]'
            }`}
          />
          {masterPaused ? 'Paused' : socketConnected ? 'Live' : 'Offline'} · {services.length}{' '}
          {services.length === 1 ? 'App' : 'Apps'}
        </span>
      </div>

      {/* Right: + Add App + ThemeSwitch + Alerts + Settings */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setAddAppOpen(true)}
          className="ruby-pill h-9 px-3.5 sm:px-4 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" strokeWidth={2.5} />
          <span>Add App</span>
        </button>

        <ThemeSwitch />

        <AlertsMenu />

        <Link
          to="/settings"
          aria-label="Settings"
          className="silver-pill w-9 h-9 rounded-full hidden sm:inline-flex items-center justify-center text-[var(--text-primary)]"
        >
          <Settings className="w-4 h-4" />
        </Link>
      </div>
    </header>
  );
}
