/**
 * Seed do Superadmin KwanzaPay
 * Conta: ildocuema@gmail.com
 *
 * Uso: node scripts/seed-superadmin.js
 * Pré-requisito: migrations 000, 002 e 003 aplicadas no Supabase.
 */
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SUPERADMIN = {
  email: 'ildocuema@gmail.com',
  password: 'Ildo7..Marques',
  fullName: 'Ildo Marques',
  role: 'superadmin',
};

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

if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
  console.error('Faltam SUPABASE_URL / SUPABASE_SECRET_KEY no backend/.env');
  process.exit(1);
}

const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findUserByEmail(email) {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  return (data.users || []).find((user) => user.email?.toLowerCase() === email.toLowerCase());
}

async function ensureRole(code, name, description) {
  const { error } = await admin.from('roles').upsert(
    { code, name, description },
    { onConflict: 'code' },
  );
  if (error) throw error;

  const { data, error: lookupError } = await admin
    .from('roles')
    .select('id, code')
    .eq('code', code)
    .maybeSingle();

  if (lookupError) throw lookupError;
  return data;
}

async function main() {
  console.log('A criar/actualizar superadmin…');

  await ensureRole('superadmin', 'Super Administrador', 'Acesso total à plataforma KwanzaPay');
  await ensureRole('admin', 'Administrador', 'Controlo global da plataforma');
  await ensureRole('developer', 'Desenvolvedor', 'Gestão de aplicações e integrações');
  await ensureRole('merchant', 'Comerciante', 'Gestão financeira e operacional da empresa');

  let user = await findUserByEmail(SUPERADMIN.email);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: SUPERADMIN.email,
      password: SUPERADMIN.password,
      email_confirm: true,
      user_metadata: {
        full_name: SUPERADMIN.fullName,
        role: SUPERADMIN.role,
      },
      app_metadata: {
        kwanzapay_role: SUPERADMIN.role,
      },
    });

    if (error) throw error;
    user = data.user;
    console.log('Utilizador Auth criado:', user.id);
  } else {
    const { error } = await admin.auth.admin.updateUserById(user.id, {
      password: SUPERADMIN.password,
      email_confirm: true,
      user_metadata: {
        full_name: SUPERADMIN.fullName,
        role: SUPERADMIN.role,
      },
      app_metadata: {
        kwanzapay_role: SUPERADMIN.role,
      },
    });
    if (error) throw error;
    console.log('Utilizador Auth já existia — password e metadata actualizados:', user.id);
  }

  const { error: profileError } = await admin.from('profiles').upsert(
    {
      id: user.id,
      full_name: SUPERADMIN.fullName,
      is_active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  if (profileError) throw profileError;

  const superadminRole = await ensureRole(
    'superadmin',
    'Super Administrador',
    'Acesso total à plataforma KwanzaPay',
  );

  await admin.from('user_roles').delete().eq('user_id', user.id);

  const { error: roleError } = await admin.from('user_roles').insert({
    user_id: user.id,
    role_id: superadminRole.id,
  });
  if (roleError) throw roleError;

  console.log('Seed concluído.');
  console.log('Email:', SUPERADMIN.email);
  console.log('Papel: superadmin');
  console.log('No login, use Portal do desenvolvedor ou Comerciante — o sistema redirecciona para Administração.');
}

main().catch((error) => {
  console.error('Falha no seed:', error.message || error);
  process.exit(1);
});
