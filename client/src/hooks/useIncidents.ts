import { useCallback, useEffect, useState } from 'react';
import { createIncidentApi, listIncidentsApi, updateIncidentApi } from '../api/incidents';
import { useLive } from '../context/LiveContext';
import type { Incident } from '../types/incident';

export function useIncidents() {
  const { refreshAll, showToast } = useLive();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listIncidentsApi();
      setIncidents(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load incidents', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void fetchIncidents();
  }, [fetchIncidents]);

  const createIncident = async (payload: Parameters<typeof createIncidentApi>[0]) => {
    const created = await createIncidentApi(payload);
    await Promise.all([fetchIncidents(), refreshAll()]);
    showToast(`Opened ${created.code}`, 'warning');
    return created;
  };

  const updateIncident = async (
    id: string,
    payload: Parameters<typeof updateIncidentApi>[1]
  ) => {
    const updated = await updateIncidentApi(id, payload);
    await Promise.all([fetchIncidents(), refreshAll()]);
    showToast(`Updated ${updated.code}`, 'success');
    return updated;
  };

  return {
    incidents,
    loading,
    fetchIncidents,
    createIncident,
    updateIncident,
  };
}
