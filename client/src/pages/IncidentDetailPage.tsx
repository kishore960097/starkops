import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Save } from 'lucide-react';
import { AppLayout } from '../layouts/AppLayout';
import { getIncidentDetailApi, updateIncidentApi } from '../api/incidents';
import { useLive } from '../context/LiveContext';
import type { Incident } from '../types/incident';
import { GlassCard } from '../components/ui/GlassCard';
import { Button } from '../components/ui/Button';
import { ISSUE_STEPS, normalizeIssueStep, type SimplifiedIssueStage } from '../constants/status';
import { formatDateTime12h } from '../utils/formatTime';
import { formatDuration } from '../utils/formatDuration';
import { cn } from '../utils/cn';

export function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { refreshAll, showToast } = useLive();

  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [problem, setProblem] = useState('');
  const [fix, setFix] = useState('');

  const loadIncident = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getIncidentDetailApi(id);
      setIncident(data);
      setProblem(data.rootCause?.problem ?? '');
      setFix(data.rootCause?.fix ?? '');
    } catch {
      showToast('Issue not found', 'error');
      navigate('/issues', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast]);

  useEffect(() => {
    void loadIncident();
  }, [loadIncident]);

  const handleStageSelect = async (stage: SimplifiedIssueStage) => {
    if (!incident) return;
    setUpdatingStage(true);
    try {
      const updated = await updateIncidentApi(incident._id, { status: stage });
      setIncident(updated);
      await refreshAll();
      showToast(
        `Issue marked ${stage === 'resolved' ? 'Fixed' : stage === 'working' ? 'Working' : 'Open'}`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status', 'error');
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incident) return;
    setSavingNotes(true);
    try {
      const updated = await updateIncidentApi(incident._id, {
        rootCause: { problem, fix },
      });
      setIncident(updated);
      showToast('Fix notes saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save notes', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const activeStage = incident ? normalizeIssueStep(incident.status) : 'open';

  return (
    <AppLayout title={incident ? `${incident.code} · Issue Details` : 'Issue Details'}>
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/issues"
          className="silver-pill h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-light-ink dark:text-dark-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Issues</span>
        </Link>
      </div>

      {loading || !incident ? (
        <GlassCard className="py-12 text-center text-[13px] text-light-muted dark:text-dark-muted">
          Loading issue details…
        </GlassCard>
      ) : (
        <>
          {/* Issue Header + 3-Step Capsule Progress */}
          <GlassCard className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[12.5px] font-bold text-ruby-600 dark:text-ruby-400">
                    {incident.code}
                  </span>
                  <span className="text-[12px] font-semibold text-light-muted dark:text-dark-muted">
                    {incident.serviceName}
                  </span>
                </div>
                <h2 className="text-[20px] font-extrabold text-light-ink dark:text-dark-ink liquid-text">
                  {incident.title}
                </h2>
                {incident.description && (
                  <p className="text-[13px] text-light-muted dark:text-dark-muted">
                    {incident.description}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-start sm:items-end gap-1 text-[12px] text-light-muted dark:text-dark-muted tabular-nums shrink-0">
                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  Started {formatDateTime12h(incident.startedAt)}
                </span>
                {incident.downtimeSeconds > 0 && (
                  <span className="font-semibold text-light-ink dark:text-dark-ink">
                    Downtime: {formatDuration(incident.downtimeSeconds)}
                  </span>
                )}
              </div>
            </div>

            {/* Glossy 3-Step Horizontal Capsule Progress */}
            <div className="grid grid-cols-3 gap-2 p-1.5 rounded-full silver-pill">
              {ISSUE_STEPS.map((step, idx) => {
                const isSelected = activeStage === step.key;
                const isPassed =
                  ISSUE_STEPS.findIndex((s) => s.key === activeStage) > idx;

                return (
                  <button
                    key={step.key}
                    type="button"
                    disabled={updatingStage}
                    onClick={() => void handleStageSelect(step.key)}
                    className={cn(
                      'h-10 rounded-full text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60',
                      isSelected
                        ? step.key === 'resolved'
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'ruby-pill text-white'
                        : isPassed
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'text-light-muted dark:text-dark-muted hover:text-light-ink dark:hover:text-dark-ink'
                    )}
                  >
                    {(isSelected || isPassed) && step.key === 'resolved' && (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{step.label}</span>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          {/* Timeline + Fix Notes Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <GlassCard className="lg:col-span-6 space-y-4">
              <h3 className="text-[15px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                Timeline
              </h3>
              {incident.timeline.length === 0 ? (
                <p className="text-[13px] text-light-muted dark:text-dark-muted">
                  No timeline events recorded yet.
                </p>
              ) : (
                <div className="space-y-3 border-l-2 border-ruby-500/25 pl-4 ml-1.5">
                  {incident.timeline.map((evt, idx) => (
                    <div key={`${evt.stage}-${idx}`} className="relative space-y-0.5">
                      <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-ruby-600 border-2 border-white dark:border-zinc-900" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-light-ink dark:text-dark-ink">
                          {evt.label}
                        </span>
                        <span className="font-mono text-[11px] text-light-muted dark:text-dark-muted tabular-nums shrink-0">
                          {formatDateTime12h(evt.timestamp)}
                        </span>
                      </div>
                      <p className="text-[12.5px] text-light-muted dark:text-dark-muted">
                        {evt.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            <GlassCard className="lg:col-span-6 space-y-4">
              <h3 className="text-[15px] font-bold text-light-ink dark:text-dark-ink liquid-text">
                Fix Notes
              </h3>
              <form onSubmit={handleSaveNotes} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="what-happened"
                    className="block text-[12.5px] font-semibold text-light-ink dark:text-dark-ink"
                  >
                    What happened?
                  </label>
                  <textarea
                    id="what-happened"
                    rows={3}
                    value={problem}
                    onChange={(e) => setProblem(e.target.value)}
                    placeholder="Briefly describe what caused the outage or slow response…"
                    className="w-full p-3.5 rounded-[18px] bento-tile text-[13px] text-light-ink dark:text-dark-ink focus:outline-none focus:ring-2 focus:ring-ruby-500/40"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="how-fixed"
                    className="block text-[12.5px] font-semibold text-light-ink dark:text-dark-ink"
                  >
                    How was it fixed?
                  </label>
                  <textarea
                    id="how-fixed"
                    rows={3}
                    value={fix}
                    onChange={(e) => setFix(e.target.value)}
                    placeholder="Record the steps taken to bring the app back online…"
                    className="w-full p-3.5 rounded-[18px] bento-tile text-[13px] text-light-ink dark:text-dark-ink focus:outline-none focus:ring-2 focus:ring-ruby-500/40"
                  />
                </div>

                <Button type="submit" variant="ruby" disabled={savingNotes}>
                  <Save className="w-4 h-4" />
                  <span>{savingNotes ? 'Saving…' : 'Save Notes'}</span>
                </Button>
              </form>
            </GlassCard>
          </div>
        </>
      )}
    </AppLayout>
  );
}
