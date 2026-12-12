import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireSuperAdmin } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import {
  getAdminOverview,
  getFeeConfig,
  listUsers,
  updateFeeConfig,
  updateUser,
} from './admin.service.js';

const router = Router();

router.use(requireAuth, requireSuperAdmin);

const updateUserSchema = z.object({
  is_active: z.boolean().optional(),
  role: z.enum(['superadmin', 'admin', 'developer', 'merchant']).optional(),
});

const feeSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  percent_fee: z.number().min(0).max(100).optional(),
  fixed_fee_aoa: z.number().min(0).optional(),
  min_fee_aoa: z.number().min(0).optional(),
  max_fee_aoa: z.number().min(0).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  is_active: z.boolean().optional(),
});

router.get('/overview', async (_req, res, next) => {
  try {
    const data = await getAdminOverview();
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const data = await listUsers();
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.patch('/users/:id', validateBody(updateUserSchema), async (req, res, next) => {
  try {
    if (req.user.role !== 'superadmin' && req.body.role === 'superadmin') {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Apenas um superadmin pode atribuir o papel superadmin.',
        },
      });
    }

    const data = await updateUser(req.params.id, req.body, req.user.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/fees', async (_req, res, next) => {
  try {
    const data = await getFeeConfig();
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.put('/fees', validateBody(feeSchema), async (req, res, next) => {
  try {
    const data = await updateFeeConfig(req.body, req.user.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

export default router;
