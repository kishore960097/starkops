import { Incident } from '../models/incident.model.js';

export async function generateIncidentCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `INC-${year}-`;

  const latest = await Incident.findOne({ code: { $regex: `^${prefix}` } })
    .sort({ code: -1 })
    .select('code')
    .lean();

  let nextNum = 1;
  if (latest?.code) {
    const parts = latest.code.split('-');
    const parsed = Number.parseInt(parts[2] ?? '0', 10);
    if (!Number.isNaN(parsed)) {
      nextNum = parsed + 1;
    }
  }

  return `${prefix}${String(nextNum).padStart(3, '0')}`;
}
