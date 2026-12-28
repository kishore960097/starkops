import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  LogOut,
  Moon,
  Shield,
  Sliders,
  Sun,
} from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLive, type CheckFrequencyOption } from '../context/LiveContext';
import { toggleMasterMonitorApi } from '../api/services';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { ToggleSwitch } from '../components/ui/ToggleSwitch';
import { BrandEmblem } from '../components/ui/BrandEmblem';
import { cn } from '../utils/cn';

const FREQUENCY_OPTIONS: Array<{ value: CheckFrequencyOption; label: string }> = [
  { value: 30, label: '30s' },
  { value: 60, label: '1m' },
  { value: 300, label: '5m' },
];

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    masterPaused,
    checkFrequency,
    setCheckFrequency,
    refreshAll,
    showToast,
  } = useLive();

  const navigate = useNavigate();

  const handleToggleMaster = async (paused: boolean) => {
    try {
      await toggleMasterMonitorApi(paused);
      await refreshAll();
      showToast(
        paused ? 'All monitoring paused' : 'Monitoring resumed',
        paused ? 'warning' : 'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to toggle monitoring', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <AppLayout title="Settings">
      {/* Account Card */}
      <GlassCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full ruby-pill flex items-center justify-center text-[17px] font-bold shrink-0">
            {(user?.name ?? 'K').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[16px] font-bold text-[var(--text-primary)] truncate">
                {user?.name ?? 'Kishore'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full silver-pill text-[11px] font-bold text-[var(--brand-solid)]">
                Admin
              </span>
            </div>
            <div className="font-mono text-[12.5px] text-[var(--text-muted)] truncate">
              {user?.email ?? 'admin@starkops'}
            </div>
          </div>
        </div>

        <Button variant="danger" onClick={handleLogout}>
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </Button>
      </GlassCard>

      {/* Clean Theme Selector: ONLY Light Theme & Dark Theme */}
      <GlassCard id="theme" className="space-y-4">
        <div>
          <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
            Theme
          </h2>
          <p className="text-[12.5px] text-[var(--text-muted)] mt-0.5">
            Choose between crisp Rose-White Light Theme or Obsidian-Burgundy Dark Theme.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={cn(
              'bento-tile rounded-[22px] p-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-all',
              theme === 'light' && 'ring-2 ring-[var(--brand-solid)]'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#FDF6F7] border border-[rgba(120,24,48,0.2)] flex items-center justify-center text-[#D61946] shrink-0">
                <Sun className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-[var(--text-primary)]">
                  Light Theme
                </div>
                <div className="text-[12px] text-[var(--text-muted)] truncate">
                  Crisp rose-white studio contrast
                </div>
              </div>
            </div>
            <span
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0',
                theme === 'light' ? 'ruby-pill text-white' : 'silver-pill'
              )}
            >
              {theme === 'light' ? 'Active' : 'Select'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={cn(
              'bento-tile rounded-[22px] p-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-all',
              theme === 'dark' && 'ring-2 ring-[var(--brand-solid)]'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#190A0F] border border-[rgba(255,195,210,0.24)] flex items-center justify-center text-[#F43F5E] shrink-0">
                <Moon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-[var(--text-primary)]">
                  Dark Theme
                </div>
                <div className="text-[12px] text-[var(--text-muted)] truncate">
                  Deep obsidian-burgundy contrast
                </div>
              </div>
            </div>
            <span
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0',
                theme === 'dark' ? 'ruby-pill text-white' : 'silver-pill'
              )}
            >
              {theme === 'dark' ? 'Active' : 'Select'}
            </span>
          </button>
        </div>
      </GlassCard>

      {/* Monitoring Controls */}
      <GlassCard className="space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[var(--brand-solid)]" />
          <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
            Monitoring Controls
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bento-tile rounded-[20px] p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[13.5px] font-bold text-[var(--text-primary)]">
                Default Check Frequency
              </div>
              <div className="text-[12px] text-[var(--text-muted)]">
                Applied to newly added apps &amp; quick status label
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-full silver-pill">
              {FREQUENCY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setCheckFrequency(opt.value);
                    showToast(`Default check frequency set to ${opt.label}`, 'info');
                  }}
                  className={cn(
                    'px-3 h-7 rounded-full text-[12px] font-bold tabular-nums cursor-pointer',
                    checkFrequency === opt.value
                      ? 'ruby-pill text-white'
                      : 'text-[var(--text-muted)]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bento-tile rounded-[20px] p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[13.5px] font-bold text-[var(--text-primary)]">
                Pause All Monitoring
              </div>
              <div className="text-[12px] text-[var(--text-muted)]">
                Temporarily suspend automatic probes across every app
              </div>
            </div>
            <ToggleSwitch
              checked={masterPaused}
              onChange={(checked) => void handleToggleMaster(checked)}
              ariaLabel="Pause All Monitoring"
            />
          </div>
        </div>
      </GlassCard>

      {/* About Brand Footer */}
      <GlassCard padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BrandEmblem size="sm" />
          <div>
            <div className="text-[13.5px] font-extrabold text-[var(--text-primary)]">
              STARK<span className="text-ruby-600 dark:text-ruby-400">OPS</span>
            </div>
            <div className="text-[11.5px] text-[var(--text-muted)]">
              Think Smart. Monitor Everything.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[12px] font-semibold text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1 text-[var(--status-online-text)]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Single-Admin Protected
          </span>
          <span className="inline-flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[var(--brand-solid)]" />
            v1.0
          </span>
        </div>
      </GlassCard>
    </AppLayout>
  );
}
