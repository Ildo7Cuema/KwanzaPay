import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env.js';

let adminClient = null;
let anonClient = null;

export function getSupabaseAdmin() {
  if (!isSupabaseConfigured) {
    return null;
  }

  if (!adminClient) {
    adminClient = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return adminClient;
}

export function getSupabaseAnon() {
  if (!isSupabaseConfigured) {
    return null;
  }

  if (!anonClient) {
    anonClient = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return anonClient;
}
