import { Router } from 'express';
import { env, isSupabaseConfigured } from '../../config/env.js';
import { getSupabaseAdmin } from '../../config/supabase.js';

const router = Router();

async function probeSchema() {
  if (!isSupabaseConfigured) {
    return { schemaReady: false, schemaError: 'Supabase não configurado' };
  }

  const admin = getSupabaseAdmin();
  const { error } = await admin.from('profiles').select('id').limit(1);
  if (!error) {
    return { schemaReady: true, schemaError: null };
  }
  return { schemaReady: false, schemaError: error.message };
}

/** Liveness — processo a responder */
router.get('/live', (_req, res) => {
  res.json({ data: { status: 'alive', service: 'kwanzapay-api' } });
});

/** Readiness — dependências críticas */
router.get('/ready', async (_req, res) => {
  const { schemaReady, schemaError } = await probeSchema();
  const ready = schemaReady;
  res.status(ready ? 200 : 503).json({
    data: {
      status: ready ? 'ready' : 'not_ready',
      schema_ready: schemaReady,
      schema_error: schemaError,
      environment: env.NODE_ENV,
    },
  });
});

router.get('/', async (_req, res) => {
  const { schemaReady, schemaError } = await probeSchema();

  res.json({
    data: {
      service: 'kwanzapay-api',
      status: 'ok',
      version: '0.1.0',
      environment: env.NODE_ENV,
      supabase_configured: isSupabaseConfigured,
      supabase_url: env.SUPABASE_URL || null,
      schema_ready: schemaReady,
      schema_error: schemaReady ? null : schemaError,
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
