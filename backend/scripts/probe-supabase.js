import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const env = Object.fromEntries(
  readFileSync(resolve(root, '.env'), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);

const jwksResponse = await fetch(env.SUPABASE_JWKS_URL);
const jwksBody = await jwksResponse.json().catch(() => null);
console.log(
  'JWKS',
  jwksResponse.status,
  Array.isArray(jwksBody?.keys) ? `keys=${jwksBody.keys.length}` : jwksBody,
);

const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

for (const table of ['profiles', 'roles', 'merchants', 'applications', 'api_keys']) {
  const { error } = await admin.from(table).select('*').limit(1);
  console.log('TABLE', table, error ? error.message : 'OK');
}
