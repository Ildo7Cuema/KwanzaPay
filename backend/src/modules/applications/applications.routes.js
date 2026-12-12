import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveSubscription } from '../../middlewares/requireSubscription.js';
import { validateBody } from '../../middlewares/validate.js';
import {
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  rotateApiKeys,
  updateApplication,
} from './applications.service.js';

const router = Router();

const createSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  websiteUrl: z.string().url().optional().or(z.literal('')),
  returnUrl: z.string().url().optional().or(z.literal('')),
});

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(500).optional().nullable(),
  websiteUrl: z.string().url().optional().nullable().or(z.literal('')),
  returnUrl: z.string().url().optional().nullable().or(z.literal('')),
  status: z.enum(['active', 'suspended']).optional(),
});

const rotateSchema = z.object({
  environment: z.enum(['sandbox', 'production']).default('sandbox'),
});

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const data = await listApplications(req.user);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireActiveSubscription, validateBody(createSchema), async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      websiteUrl: req.body.websiteUrl || undefined,
      returnUrl: req.body.returnUrl || undefined,
    };
    const data = await createApplication(req.user, payload);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const data = await getApplication(req.user, req.params.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', validateBody(updateSchema), async (req, res, next) => {
  try {
    const data = await updateApplication(req.user, req.params.id, req.body);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const data = await deleteApplication(req.user, req.params.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/:id/api-keys/rotate',
  requireActiveSubscription,
  validateBody(rotateSchema),
  async (req, res, next) => {
    try {
      const data = await rotateApiKeys(req.user, req.params.id, req.body.environment);
      res.json({ data });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
