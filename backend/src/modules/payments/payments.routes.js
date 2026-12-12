import { Router } from 'express';
import { z } from 'zod';
import { authenticateApiKey } from '../applications/apiKeyAuth.js';
import { requireAuth } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import {
  cancelPayment,
  confirmSandboxPayment,
  createPayment,
  getPaymentById,
  listPayments,
  resolveMerchantAccess,
} from './payments.service.js';
import { getProviderAdapter } from '../providers/index.js';

const router = Router();

const createSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().default('AOA'),
  description: z.string().max(500).optional(),
  reference: z.string().max(120).optional(),
  metadata: z.record(z.any()).optional(),
});

const sandboxCreateSchema = createSchema.extend({
  application_id: z.string().uuid(),
});

const confirmSchema = z.object({
  simulate: z.enum(['succeeded', 'failed', 'pending']).default('succeeded'),
});

function publicPaymentView(payment) {
  return {
    id: payment.id,
    amount: payment.amount,
    currency: payment.currency,
    description: payment.description,
    reference: payment.reference,
    status: payment.status,
    environment: payment.environment,
    checkout_url: payment.checkout_url,
    created_at: payment.created_at,
  };
}

router.get('/methods', async (_req, res, next) => {
  try {
    const methods = await getProviderAdapter('sandbox').getAvailableMethods();
    res.json({ data: methods });
  } catch (error) {
    next(error);
  }
});

router.post('/', authenticateApiKey, validateBody(createSchema), async (req, res, next) => {
  try {
    const idempotencyKey = req.headers['idempotency-key'];
    const data = await createPayment(req.apiAuth, req.body, idempotencyKey);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
});

/** Cria pagamento sandbox a partir do painel (JWT), sem expor a secret key. */
router.post('/sandbox', requireAuth, validateBody(sandboxCreateSchema), async (req, res, next) => {
  try {
    const access = await resolveMerchantAccess(req.user);
    const { application_id: applicationId, ...body } = req.body;
    const data = await createPayment(
      {
        applicationId,
        merchantId: access.isAdmin ? undefined : access.merchantId,
        environment: 'sandbox',
        allowMerchantScope: !access.isAdmin,
        isAdmin: access.isAdmin,
      },
      body,
      req.headers['idempotency-key'],
    );
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const access = await resolveMerchantAccess(req.user);
    const data = await listPayments(
      access.isAdmin ? {} : { merchantId: access.merchantId },
      { status: req.query.status, limit: req.query.limit },
    );
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    // Checkout público (campos limitados) ou acesso autenticado
    if (req.headers.authorization?.startsWith('Bearer sk_')) {
      return authenticateApiKey(req, res, async (err) => {
        if (err) return next(err);
        try {
          const payment = await getPaymentById(req.params.id, {
            applicationId: req.apiAuth.applicationId,
          });
          res.json({ data: payment });
        } catch (error) {
          next(error);
        }
      });
    }

    if (req.headers.authorization?.startsWith('Bearer ')) {
      return requireAuth(req, res, async (err) => {
        if (err) return next(err);
        try {
          const access = await resolveMerchantAccess(req.user);
          const payment = await getPaymentById(
            req.params.id,
            access.isAdmin ? {} : { merchantId: access.merchantId },
          );
          res.json({ data: payment });
        } catch (error) {
          next(error);
        }
      });
    }

    const payment = await getPaymentById(req.params.id);
    res.json({ data: publicPaymentView(payment) });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/cancel', authenticateApiKey, async (req, res, next) => {
  try {
    const data = await cancelPayment(req.params.id, {
      applicationId: req.apiAuth.applicationId,
    });
    res.json({ data });
  } catch (error) {
    if (error.code === 'INVALID_STATE_TRANSITION') {
      return next(new AppError(error.message, 409, error.code));
    }
    next(error);
  }
});

router.post('/:id/confirm', validateBody(confirmSchema), async (req, res, next) => {
  try {
    const payment = await getPaymentById(req.params.id);
    if (payment.environment !== 'sandbox') {
      throw new AppError('Confirmação directa só é permitida em sandbox.', 403, 'SANDBOX_ONLY');
    }
    const data = await confirmSandboxPayment(req.params.id, req.body.simulate);
    res.json({ data: publicPaymentView(data) });
  } catch (error) {
    if (error.code === 'INVALID_STATE_TRANSITION') {
      return next(new AppError(error.message, 409, error.code));
    }
    next(error);
  }
});

export default router;
