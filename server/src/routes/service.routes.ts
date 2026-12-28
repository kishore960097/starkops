import { Router } from 'express';
import * as serviceController from '../controllers/service.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import {
  createServiceSchema,
  testUrlSchema,
  updateServiceSchema,
} from '../validators/service.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', serviceController.list);
router.post(
  '/test-url',
  requireRole('admin', 'devops', 'developer'),
  validate(testUrlSchema),
  serviceController.testUrl
);
router.post(
  '/monitor/toggle',
  requireRole('admin', 'devops'),
  serviceController.toggleMasterMonitor
);
router.get('/:id', serviceController.detail);
router.post(
  '/',
  requireRole('admin', 'devops', 'developer'),
  validate(createServiceSchema),
  serviceController.create
);
router.patch(
  '/:id',
  requireRole('admin', 'devops', 'developer'),
  validate(updateServiceSchema),
  serviceController.update
);
router.post(
  '/:id/check',
  requireRole('admin', 'devops', 'developer'),
  serviceController.checkNow
);
router.delete('/:id', requireRole('admin', 'devops'), serviceController.remove);

export default router;
