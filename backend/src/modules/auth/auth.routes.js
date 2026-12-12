import { Router } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { env, isSupabaseConfigured } from '../../config/env.js';
import { validateBody } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { getMe, signInWithPassword, signUpWithPassword } from './auth.service.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2).optional(),
  role: z.enum(['developer', 'merchant']).optional().default('developer'),
});

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2).optional(),
  role: z.enum(['developer', 'merchant']).optional().default('developer'),
});

router.get('/status', (_req, res) => {
  res.json({
    data: {
      supabase_configured: isSupabaseConfigured,
      providers: isSupabaseConfigured ? ['supabase', 'dev-local'] : ['dev-local'],
    },
  });
});

router.post('/signup', validateBody(signupSchema), async (req, res, next) => {
  try {
    const data = await signUpWithPassword(req.body);
    res.status(201).json({ data });
  } catch (error) {
    next(error);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const data = await signInWithPassword(req.body);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

router.post('/dev-login', validateBody(loginSchema), (req, res) => {
  const { email, role } = req.body;

  const token = jwt.sign(
    {
      sub: `dev-${Buffer.from(email).toString('base64url')}`,
      email,
      role,
      merchant_id:
        role === 'merchant' || role === 'developer'
          ? '00000000-0000-4000-8000-000000000001'
          : null,
    },
    env.JWT_SECRET,
    { expiresIn: '8h' },
  );

  res.json({
    data: {
      access_token: token,
      token_type: 'Bearer',
      expires_in: 28800,
      user: { email, role, id: `dev-${Buffer.from(email).toString('base64url')}` },
      mode: 'dev-local',
    },
  });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const data = await getMe(req.user);
    res.json({ data });
  } catch (error) {
    next(error);
  }
});

export default router;
