import { ActivityLog } from '../models/activityLog.model.js';

export async function listActivityLogs(search?: string) {
  const query: Record<string, unknown> = {};
  if (search) {
    query.$or = [
      { actorName: { $regex: search, $options: 'i' } },
      { action: { $regex: search, $options: 'i' } },
      { target: { $regex: search, $options: 'i' } },
    ];
  }
  return ActivityLog.find(query).sort({ createdAt: -1 }).limit(100).lean();
}
