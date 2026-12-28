import { NavLink } from 'react-router-dom';
import { AlertTriangle, Bell, Home, LayoutGrid, Settings } from 'lucide-react';
import { useLive } from '../../context/LiveContext';
import { cn } from '../../utils/cn';

const MOBILE_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/apps', label: 'Apps', icon: LayoutGrid, end: false },
  { to: '/issues', label: 'Issues', icon: AlertTriangle, end: false, badge: 'issues' as const },
  { to: '/alerts', label: 'Alerts', icon: Bell, end: false, badge: 'alerts' as const },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

export function MobileDock() {
  const { activeIncidents, unreadAlertsCount } = useLive();

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-3 left-3 right-3 z-40 spatial-frame rounded-full p-1.5 flex items-center justify-around shadow-2xl"
    >
      {MOBILE_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'relative flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all',
                isActive
                  ? 'ruby-pill text-white'
                  : 'text-light-muted dark:text-dark-muted'
              )
            }
          >
            <Icon className="w-4 h-4" />
            <span>{item.label}</span>

            {item.badge === 'issues' && activeIncidents.length > 0 && (
              <span className="absolute top-0.5 right-1.5 w-2 h-2 rounded-full bg-amber-400" />
            )}
            {item.badge === 'alerts' && unreadAlertsCount > 0 && (
              <span className="absolute top-0.5 right-1.5 w-2 h-2 rounded-full bg-amber-500" />
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
