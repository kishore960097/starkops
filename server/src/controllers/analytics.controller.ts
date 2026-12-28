import type { Request, Response } from 'express';
import { getAnalyticsSummary } from '../services/analytics.service.js';

export async function summary(req: Request, res: Response): Promise<void> {
  const range = typeof req.query.range === 'string' ? req.query.range : '24H';
  const data = await getAnalyticsSummary(range);
  res.status(200).json({ success: true, data });
}
