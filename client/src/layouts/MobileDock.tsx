import { NavLink } from 'react-router-dom';
import { AlertOctagon, LayoutDashboard, Network, Server, Settings } from 'lucide-react';
import { useLive } from '../context/LiveContext';
import { cn } from '../utils/cn';

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/incidents', label: 'Incidents', icon: AlertOctagon, badge: true },
  { to: '/topology', label: 'Map', icon: Network },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function MobileDock() {
  const { activeIncidents } = useLive();

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-gutter-base left-1/2 -translate-x-1/2 z-50 flex items-center gap-gutter-sm px-gutter-base py-2 rounded-full glass-pill shadow-[0_12px_32px_rgba(15,23,42,0.16)]"
    >
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            aria-label={tab.label}
            className={({ isActive }) =>
              cn(
                'relative w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                isActive
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              )
            }
          >
            <Icon className="w-5 h-5" />
            {tab.badge && activeIncidents.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-critical-crimson" />
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
