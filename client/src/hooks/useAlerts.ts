import { markAllAlertsReadApi, markAlertReadApi } from '../api/alerts';
import { useLive } from '../context/LiveContext';

export function useAlerts() {
  const { alerts, unreadAlertsCount, refreshAll, showToast } = useLive();

  const markRead = async (id: string) => {
    try {
      await markAlertReadApi(id);
      await refreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to mark alert read', 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await markAllAlertsReadApi();
      await refreshAll();
      showToast('All alerts marked as read', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to mark alerts read', 'error');
    }
  };

  return {
    alerts,
    unreadAlertsCount,
    markRead,
    markAllRead,
  };
}
