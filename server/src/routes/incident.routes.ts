import { Router } from 'express';
import * as incidentController from '../controllers/incident.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
} from '../validators/incident.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', incidentController.list);
router.get('/:id', incidentController.detail);
router.post(
  '/',
  requireRole('admin', 'devops', 'developer'),
  validate(createIncidentSchema),
  incidentController.create
);
router.patch(
  '/:id',
  requireRole('admin', 'devops', 'developer'),
  validate(updateIncidentSchema),
  incidentController.update
);

export default router;
