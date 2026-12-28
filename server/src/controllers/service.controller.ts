import type { Request, Response } from 'express';
import * as serviceService from '../services/service.service.js';
import {
  checkSingleServiceNow,
  getMonitorState,
  setMasterPaused,
} from '../monitor/scheduler.js';
import { AppError } from '../utils/appError.js';

export async function list(req: Request, res: Response): Promise<void> {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const services = await serviceService.listServices({ status, search });
  res.status(200).json({
    success: true,
    data: { services, monitor: getMonitorState() },
  });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const data = await serviceService.getServiceDetail(String(req.params.id));
  res.status(200).json({ success: true, data });
}

export async function testUrl(req: Request, res: Response): Promise<void> {
  const { url, method, timeoutMs } = req.body;
  const result = await serviceService.testTargetUrl(url, method, timeoutMs);
  res.status(200).json({ success: true, data: result });
}

export async function create(req: Request, res: Response): Promise<void> {
  const service = await serviceService.createService(req.body, {
    id: req.user!.id,
    name: req.user!.name,
  });
  res.status(201).json({ success: true, data: { service } });
}

export async function update(req: Request, res: Response): Promise<void> {
  const service = await serviceService.updateService(String(req.params.id), req.body, {
    id: req.user!.id,
    name: req.user!.name,
  });
  res.status(200).json({ success: true, data: { service } });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const result = await serviceService.deleteService(String(req.params.id), {
    id: req.user!.id,
    name: req.user!.name,
  });
  res.status(200).json({ success: true, data: result });
}

export async function checkNow(req: Request, res: Response): Promise<void> {
  const service = await checkSingleServiceNow(String(req.params.id));
  if (!service) {
    throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
  }
  res.status(200).json({ success: true, data: { service } });
}

export async function toggleMasterMonitor(req: Request, res: Response): Promise<void> {
  const paused = Boolean(req.body?.paused);
  const state = setMasterPaused(paused);
  res.status(200).json({ success: true, data: state });
}
