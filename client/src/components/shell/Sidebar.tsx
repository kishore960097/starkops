import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Home,
  LayoutGrid,
  LogOut,
  Radio,
  Settings,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLive } from '../../context/LiveContext';
import { BrandEmblem } from '../ui/BrandEmblem';
import { cn } from '../../utils/cn';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/apps', label: 'My Apps', icon: LayoutGrid, end: false },
  { to: '/issues', label: 'Issues', icon: AlertTriangle, end: false, badgeKey: 'issues' as const },
  { to: '/alerts', label: 'Alerts', icon: Bell, end: false, badgeKey: 'alerts' as const },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const { activeIncidents, unreadAlertsCount, socketConnected, masterPaused } = useLive();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside className="hidden md:flex w-[248px] shrink-0 flex-col justify-between gap-4">
      <div className="spatial-frame liquid-caustic rounded-[32px] p-4 flex-1 flex flex-col justify-between gap-5">
        {/* Top Brand + 5 Navigation Links */}
        <div className="space-y-6">
          {/* Clean Brand Header (Zero white sticker background) */}
          <div className="flex items-center gap-3 px-1.5 pt-1">
            <BrandEmblem size="md" />
            <div className="min-w-0">
              <div className="text-[16px] font-extrabold tracking-tight leading-none liquid-text">
                <span className="text-light-ink dark:text-dark-ink">STARK</span>
                <span className="text-ruby-600 dark:text-ruby-400">OPS</span>
              </div>
              <div className="text-[10.5px] font-medium text-light-muted dark:text-dark-muted mt-1 leading-tight truncate">
                Think Smart. Monitor Everything.
              </div>
            </div>
          </div>

          {/* 5 Simple Navigation Items */}
          <nav aria-label="Main navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[18px] text-[13.5px] font-semibold transition-all',
                      isActive
                        ? 'ruby-pill text-white'
                        : 'nav-glass-item text-[var(--text-secondary)]'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>

                      {item.badgeKey === 'issues' && activeIncidents.length > 0 && (
                        <span
                          className={cn(
                            'tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0',
                            isActive
                              ? 'bg-white/25 text-white'
                              : 'bg-[var(--brand-solid)] text-white'
                          )}
                        >
                          {activeIncidents.length}
                        </span>
                      )}

                      {item.badgeKey === 'alerts' && unreadAlertsCount > 0 && (
                        <span
                          className={cn(
                            'w-2.5 h-2.5 rounded-full shrink-0',
                            isActive ? 'bg-amber-300' : 'bg-amber-500'
                          )}
                          aria-label={`${unreadAlertsCount} unread alerts`}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Engine Status + Kishore Admin Card */}
        <div className="space-y-3">
          {/* Live Engine Ready Pill */}
          <div className="bento-tile rounded-[20px] px-3.5 py-3 flex items-center gap-2.5">
            <span
              className={cn(
                'w-2.5 h-2.5 rounded-full shrink-0',
                masterPaused
                  ? 'bg-amber-500'
                  : socketConnected
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-slate-400'
              )}
            />
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-bold text-light-ink dark:text-dark-ink truncate liquid-text">
                {masterPaused
                  ? 'Monitoring Paused'
                  : socketConnected
                    ? 'Live Engine Ready'
                    : 'Connecting Stream…'}
              </div>
              <div className="text-[11px] text-light-muted dark:text-dark-muted truncate">
                {masterPaused ? 'Checks suspended' : 'Real-time probes active'}
              </div>
            </div>
            <Radio className="w-3.5 h-3.5 text-ruby-600 dark:text-ruby-400 shrink-0" />
          </div>

          {/* Kishore · Admin Card with Floating Menu & Direct Log Out Button */}
          <div ref={menuRef} className="relative">
            {menuOpen && (
              <div className="bento-tile absolute bottom-full left-0 right-0 mb-2 z-40 rounded-[20px] p-1.5 shadow-xl space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[14px] text-[13px] font-semibold text-light-ink dark:text-dark-ink hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-light-muted dark:text-dark-muted" />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[14px] text-[13px] font-semibold text-ruby-600 dark:text-ruby-400 hover:bg-ruby-600/10 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out</span>
                </button>
              </div>
            )}

            <div className="bento-tile rounded-[22px] p-2.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-full ruby-pill flex items-center justify-center text-[13px] font-bold shrink-0">
                  {(user?.name ?? 'K').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-light-ink dark:text-dark-ink truncate liquid-text">
                    {user?.name ?? 'Kishore'}
                  </div>
                  <div className="text-[11px] font-medium text-light-muted dark:text-dark-muted truncate capitalize">
                    {user?.role ?? 'Admin'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Log Out"
                aria-label="Log Out"
                className="w-8 h-8 rounded-full silver-pill flex items-center justify-center text-ruby-600 dark:text-ruby-400 hover:scale-105 transition-transform shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
