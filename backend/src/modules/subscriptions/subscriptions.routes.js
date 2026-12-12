import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import {
  confirmSandboxSubscriptionPayment,
  getSubscriptionInvoiceForUser,
  getSubscriptionStatusForUser,
  listSubscriptionInvoicesForUser,
  listSubscriptionPlans,
  startSubscriptionCheckout,
} from './subscriptions.service.js';

const router = Router();

const checkoutSchema = z.object({
  planCode: z.enum([
    'starter',
    'profissional',
    'business',
    'business_semestral',
    'enterprise',
  ]),
});

const confirmSchema = z
  .object({
    paymentMethod: z
      .enum(['multicaixa_express', 'referencia', 'platform_sandbox'])
      .optional()
      .default('multicaixa_express'),
  })
  .default({});

router.get('/plans', async (_req, res, next) => {
  try {
    const data = await listSubscriptionPlans();
    res.json({
      data,
      meta: {
        model: 'freemium',
        base_monthly_aoa: 15000,
        upgrade_only: true,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const data = await getSubscriptionStatusForUser(req.user);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/invoices', requireAuth, async (req, res, next) => {
  try {
    const data = await listSubscriptionInvoicesForUser(req.user);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/invoices/:id', requireAuth, async (req, res, next) => {
  try {
    const data = await getSubscriptionInvoiceForUser(req.user, req.params.id);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.post('/checkout', requireAuth, validateBody(checkoutSchema), async (req, res, next) => {
  try {
    const data = await startSubscriptionCheckout(req.user, req.body.planCode);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/:id/confirm-sandbox',
  requireAuth,
  validateBody(confirmSchema),
  async (req, res, next) => {
    try {
      const data = await confirmSandboxSubscriptionPayment(req.user, req.params.id, {
        paymentMethod: req.body.paymentMethod,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
