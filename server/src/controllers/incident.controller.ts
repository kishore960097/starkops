import type { Request, Response } from 'express';
import * as incidentService from '../services/incident.service.js';

export async function list(req: Request, res: Response): Promise<void> {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const severity = typeof req.query.severity === 'string' ? req.query.severity : undefined;
  const incidents = await incidentService.listIncidents({ status, severity });
  res.status(200).json({ success: true, data: { incidents } });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const incident = await incidentService.getIncidentById(String(req.params.id));
  res.status(200).json({ success: true, data: { incident } });
}

export async function create(req: Request, res: Response): Promise<void> {
  const incident = await incidentService.createIncident(req.body, {
    id: req.user!.id,
    name: req.user!.name,
  });
  res.status(201).json({ success: true, data: { incident } });
}

export async function update(req: Request, res: Response): Promise<void> {
  const incident = await incidentService.updateIncident(String(req.params.id), req.body, {
    id: req.user!.id,
    name: req.user!.name,
  });
  res.status(200).json({ success: true, data: { incident } });
}
