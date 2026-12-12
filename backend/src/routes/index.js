import { Router } from 'express';
import healthRoutes from '../modules/health/health.routes.js';
import authRoutes from '../modules/auth/auth.routes.js';
import applicationsRoutes from '../modules/applications/applications.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import paymentsRoutes from '../modules/payments/payments.routes.js';
import docsRoutes from '../modules/docs/docs.routes.js';
import subscriptionsRoutes from '../modules/subscriptions/subscriptions.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/subscriptions', subscriptionsRoutes);
router.use('/applications', applicationsRoutes);
router.use('/admin', adminRoutes);
router.use('/payments', paymentsRoutes);
router.use(docsRoutes);

export default router;
