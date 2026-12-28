import { Router } from 'express';
import * as alertController from '../controllers/alert.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';

const router = Router();

router.use(requireAuth);

router.get('/', alertController.list);
router.patch('/read-all', requireRole('admin', 'devops', 'developer'), alertController.markAllRead);
router.patch('/:id/read', requireRole('admin', 'devops', 'developer'), alertController.markRead);

export default router;
