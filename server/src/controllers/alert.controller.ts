import type { Request, Response } from 'express';
import * as alertService from '../services/alert.service.js';

export async function list(req: Request, res: Response): Promise<void> {
  const severity = typeof req.query.severity === 'string' ? req.query.severity : undefined;
  const unread = req.query.unread === 'true';
  const data = await alertService.listAlerts({ severity, unread });
  res.status(200).json({ success: true, data });
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const alert = await alertService.markAlertRead(String(req.params.id));
  res.status(200).json({ success: true, data: { alert } });
}

export async function markAllRead(_req: Request, res: Response): Promise<void> {
  const result = await alertService.markAllAlertsRead();
  res.status(200).json({ success: true, data: result });
}
