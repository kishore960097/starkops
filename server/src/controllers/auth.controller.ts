import type { Request, Response } from 'express';
import * as authService from '../services/auth.service.js';

export async function register(_req: Request, res: Response): Promise<void> {
  res.status(403).json({
    success: false,
    error: {
      code: 'REGISTRATION_DISABLED',
      message: 'Registration is disabled.',
    },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await authService.loginUser(req.body);
  res.status(200).json({ success: true, data: result });
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.getCurrentUser(req.user!.id);
  res.status(200).json({ success: true, data: { user } });
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const user = await authService.updateCurrentUser(req.user!.id, req.body);
  res.status(200).json({ success: true, data: { user } });
}
