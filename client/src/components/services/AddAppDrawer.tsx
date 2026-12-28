import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Globe, XCircle } from 'lucide-react';
import { useLive } from '../../context/LiveContext';
import { createServiceApi, testServiceUrlApi, updateServiceApi } from '../../api/services';
import type { MonitoredService, TestUrlResult } from '../../types/service';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';

interface AddAppDrawerProps {
  openOverride?: boolean;
  onCloseOverride?: () => void;
  editingService?: MonitoredService | null;
  onSaved?: (svc: MonitoredService) => void;
}

export function AddAppDrawer({
  openOverride,
  onCloseOverride,
  editingService,
  onSaved,
}: AddAppDrawerProps) {
  const { addAppOpen, setAddAppOpen, checkFrequency, refreshAll, showToast } = useLive();

  const open = typeof openOverride === 'boolean' ? openOverride : addAppOpen;
  const closeDrawer = () => {
    if (onCloseOverride) {
      onCloseOverride();
    } else {
      setAddAppOpen(false);
    }
  };

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [intervalSeconds, setIntervalSeconds] = useState<number>(checkFrequency || 30);
  const [timeoutMs, setTimeoutMs] = useState<number>(10000);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<TestUrlResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setTestResult(null);
    if (editingService) {
      setName(editingService.name);
      setUrl(editingService.url);
      setIntervalSeconds(editingService.intervalSeconds || 30);
      setTimeoutMs(editingService.timeoutMs || 10000);
      setShowAdvanced(false);
    } else {
      setName('');
      setUrl('');
      setIntervalSeconds(checkFrequency || 30);
      setTimeoutMs(10000);
      setShowAdvanced(false);
    }
  }, [open, editingService, checkFrequency]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmedName = name.trim();
    const trimmedUrl = url.trim();

    if (!trimmedName || !trimmedUrl) {
      setErrorMsg('Please enter both an App Name and an App URL.');
      return;
    }

    if (editingService) {
      setSaving(true);
      try {
        const updated = await updateServiceApi(editingService._id, {
          name: trimmedName,
          url: trimmedUrl,
          intervalSeconds,
          timeoutMs,
        });
        await refreshAll();
        showToast(`Updated ${updated.name}`, 'success');
        onSaved?.(updated);
        closeDrawer();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to save app changes.');
      } finally {
        setSaving(false);
      }
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const probe = await testServiceUrlApi({
        url: trimmedUrl,
        method: 'GET',
        timeoutMs,
      });
      setTestResult(probe);

      if (!probe.isUp) {
        setErrorMsg(
          probe.errorMessage ||
            `Target returned HTTP ${probe.statusCode ?? 'error'} (${probe.latencyMs} ms). Fix URL or verify it is reachable.`
        );
        setTesting(false);
        return;
      }

      setSaving(true);
      const created = await createServiceApi({
        name: trimmedName,
        url: trimmedUrl,
        method: 'GET',
        intervalSeconds,
        timeoutMs,
        latencyThresholdMs: 2500,
      });
      await refreshAll();
      showToast(`Connected ${created.name} (${probe.latencyMs} ms)`, 'success');
      onSaved?.(created);
      closeDrawer();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setTesting(false);
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={closeDrawer}
      title={editingService ? 'Edit App' : 'Add App'}
      subtitle={
        editingService
          ? 'Update app name, endpoint URL, or probe timings.'
          : 'Enter your website or API URL. We will test it live before adding.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="app-name-input"
            className="block text-[12.5px] font-semibold text-light-ink dark:text-dark-ink"
          >
            App Name
          </label>
          <input
            id="app-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. QGo Backend"
            required
            className="w-full h-11 px-4 rounded-[18px] bento-tile text-[14px] text-light-ink dark:text-dark-ink focus:outline-none focus:ring-2 focus:ring-ruby-500/40"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="app-url-input"
            className="block text-[12.5px] font-semibold text-light-ink dark:text-dark-ink"
          >
            App URL
          </label>
          <div className="relative">
            <Globe className="w-4 h-4 text-light-muted dark:text-dark-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="app-url-input"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setTestResult(null);
              }}
              placeholder="https://your-app.com/health"
              required
              className="w-full h-11 pl-10 pr-4 rounded-[18px] bento-tile font-mono text-[13px] text-light-ink dark:text-dark-ink focus:outline-none focus:ring-2 focus:ring-ruby-500/40"
            />
          </div>
        </div>

        {/* Collapsible More Options */}
        <div className="rounded-[20px] bento-tile p-3.5 space-y-3">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between text-[12.5px] font-semibold text-light-muted dark:text-dark-muted hover:text-light-ink dark:hover:text-dark-ink cursor-pointer"
          >
            <span>More options</span>
            {showAdvanced ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="block text-[11.5px] font-semibold text-light-muted dark:text-dark-muted">
                  Check Interval
                </label>
                <select
                  value={intervalSeconds}
                  onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-[14px] silver-pill text-[12.5px] font-semibold text-light-ink dark:text-dark-ink focus:outline-none"
                >
                  <option value={30}>Every 30s</option>
                  <option value={60}>Every 1m</option>
                  <option value={300}>Every 5m</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11.5px] font-semibold text-light-muted dark:text-dark-muted">
                  Timeout
                </label>
                <select
                  value={timeoutMs}
                  onChange={(e) => setTimeoutMs(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-[14px] silver-pill text-[12.5px] font-semibold text-light-ink dark:text-dark-ink focus:outline-none"
                >
                  <option value={5000}>5s</option>
                  <option value={10000}>10s (Recommended)</option>
                  <option value={15000}>15s</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Live Test Feedback */}
        {testResult && testResult.isUp && (
          <div className="rounded-[18px] bg-[var(--status-online-bg)] border border-emerald-500/30 px-4 py-3 flex items-center gap-2.5 text-[13px] font-semibold text-[var(--status-online-text)] tabular-nums">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Online · {testResult.statusCode ?? 200} · {testResult.latencyMs} ms
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-[18px] bg-[var(--status-down-bg)] border border-rose-500/35 px-4 py-3 flex items-start gap-2.5 text-[12.5px] font-medium text-[var(--status-down-text)]">
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="silver" onClick={closeDrawer}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="ruby"
            disabled={testing || saving}
            className="min-w-[140px]"
          >
            {editingService
              ? saving
                ? 'Saving…'
                : 'Save Changes'
              : testing
                ? 'Testing URL…'
                : saving
                  ? 'Adding App…'
                  : 'Test & Add'}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
