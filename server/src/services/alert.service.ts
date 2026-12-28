import { Alert } from '../models/alert.model.js';
import { AppError } from '../utils/appError.js';

export async function listAlerts(filters?: { severity?: string; unread?: boolean }) {
  const query: Record<string, unknown> = {};
  if (filters?.severity && filters.severity !== 'all') {
    query.severity = filters.severity;
  }
  if (filters?.unread) {
    query.isRead = false;
  }

  const [alerts, unreadCount] = await Promise.all([
    Alert.find(query).sort({ createdAt: -1 }).limit(100).lean(),
    Alert.countDocuments({ isRead: false }),
  ]);

  return { alerts, unreadCount };
}

export async function markAlertRead(id: string) {
  const alert = await Alert.findByIdAndUpdate(
    id,
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  if (!alert) {
    throw new AppError('Alert not found', 404, 'ALERT_NOT_FOUND');
  }
  return alert;
}

export async function markAllAlertsRead() {
  await Alert.updateMany({ isRead: false }, { $set: { isRead: true } });
  return { unreadCount: 0 };
}
