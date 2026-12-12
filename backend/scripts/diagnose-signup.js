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

const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const select = await admin.from('profiles').select('id').limit(1);
console.log('profiles.select', select.error?.message || 'OK');

const email = `diag_${Date.now()}@kwanzapay.test`;
const created = await admin.auth.admin.createUser({
  email,
  password: 'password123',
  email_confirm: true,
  user_metadata: { full_name: 'Diagnostico', role: 'developer' },
});

if (created.error) {
  console.log('auth.createUser', created.error.message);
  process.exit(1);
}

console.log('auth.createUser', 'OK', created.data.user.id);

const upsert = await admin.from('profiles').upsert({
  id: created.data.user.id,
  full_name: 'Diagnostico',
});
console.log('profiles.upsert', upsert.error?.message || 'OK');

await admin.auth.admin.deleteUser(created.data.user.id);
console.log('cleanup', 'done');
