import { getSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../middlewares/errorHandler.js';

const PERIOD_LABELS = {
  monthly: 'Mensal',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  annual: 'Anual',
};

/** Hierarquia: só é permitido mudar para um plano com tier superior. */
export const PLAN_TIER = {
  starter: 0,
  profissional: 1,
  business: 2,
  business_semestral: 3,
  enterprise: 4,
};

export const PLAN_CODES = Object.keys(PLAN_TIER);

function getAdminOrThrow() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
  }
  return admin;
}

function isSchemaMissing(message = '') {
  return /relation|does not exist|schema cache/i.test(message);
}

export function planTier(code) {
  return PLAN_TIER[code] ?? -1;
}

export function formatPlan(plan) {
  if (!plan) return null;
  const months = Number(plan.interval_months || 1);
  const price = Number(plan.price_aoa || 0);
  const isFree = price <= 0;
  const code = plan.code;
  return {
    id: plan.id,
    code,
    name: plan.name,
    billing_period: plan.billing_period,
    billing_period_label: PERIOD_LABELS[plan.billing_period] || plan.billing_period,
    interval_months: months,
    price_aoa: price,
    monthly_equivalent_aoa: isFree ? 0 : Number((price / Math.max(months, 1)).toFixed(2)),
    percent_fee: Number(plan.percent_fee || 0),
    fixed_fee_aoa: Number(plan.fixed_fee_aoa || 0),
    description: plan.description,
    sort_order: plan.sort_order,
    is_free: isFree,
    tier: planTier(code),
  };
}

const FALLBACK_PLANS = [
  {
    id: 'fallback-starter',
    code: 'starter',
    name: 'Starter',
    billing_period: 'monthly',
    interval_months: 120,
    price_aoa: 0,
    percent_fee: 2.5,
    fixed_fee_aoa: 50,
    description: 'Grátis para começar. Comissão: 2,5% + 50 AOA por pagamento.',
    sort_order: 1,
  },
  {
    id: 'fallback-profissional',
    code: 'profissional',
    name: 'Profissional',
    billing_period: 'monthly',
    interval_months: 1,
    price_aoa: 15000,
    percent_fee: 1.5,
    fixed_fee_aoa: 35,
    description: '15 000 AOA / mês. Comissão: 1,5% + 35 AOA.',
    sort_order: 2,
  },
  {
    id: 'fallback-business',
    code: 'business',
    name: 'Business',
    billing_period: 'quarterly',
    interval_months: 3,
    price_aoa: 45000,
    percent_fee: 1.0,
    fixed_fee_aoa: 25,
    description: '45 000 AOA / trimestre. Comissão: 1,0% + 25 AOA.',
    sort_order: 3,
  },
  {
    id: 'fallback-business-semestral',
    code: 'business_semestral',
    name: 'Business Semestral',
    billing_period: 'semiannual',
    interval_months: 6,
    price_aoa: 90000,
    percent_fee: 0.9,
    fixed_fee_aoa: 25,
    description: '90 000 AOA / semestre. Comissão: 0,9% + 25 AOA.',
    sort_order: 4,
  },
  {
    id: 'fallback-enterprise',
    code: 'enterprise',
    name: 'Enterprise',
    billing_period: 'annual',
    interval_months: 12,
    price_aoa: 180000,
    percent_fee: 0.7,
    fixed_fee_aoa: 20,
    description: '180 000 AOA / ano. Comissão: 0,7% + 20 AOA.',
    sort_order: 5,
  },
];

function formatInvoice(row) {
  if (!row) return null;
  return {
    id: row.id,
    invoice_number: row.invoice_number,
    plan_code: row.plan_code,
    plan_name: row.plan_name,
    amount_aoa: Number(row.amount_aoa),
    currency: row.currency || 'AOA',
    status: row.status,
    issued_at: row.issued_at,
    paid_at: row.paid_at,
    period_start: row.period_start,
    period_end: row.period_end,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    payment_method: row.payment_method,
    subscription_id: row.subscription_id,
    merchant_id: row.merchant_id,
    metadata: row.metadata || {},
  };
}

export async function listSubscriptionPlans() {
  const admin = getAdminOrThrow();
  const { data, error } = await admin
    .from('subscription_plans')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    if (isSchemaMissing(error.message)) {
      return FALLBACK_PLANS.map(formatPlan);
    }
    throw new AppError(error.message, 500, 'SUBSCRIPTION_PLANS_FAILED');
  }

  if (!data?.length) {
    return FALLBACK_PLANS.map(formatPlan);
  }

  if (!data.some((plan) => plan.code === 'starter')) {
    return FALLBACK_PLANS.map(formatPlan);
  }

  return data.map(formatPlan);
}

export async function resolveMerchantIdForUser(user) {
  if (user?.merchantId) return user.merchantId;

  const admin = getAdminOrThrow();
  const { data, error } = await admin
    .from('merchant_members')
    .select('merchant_id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new AppError(error.message, 500, 'MERCHANT_LOOKUP_FAILED');
  }
  if (!data?.merchant_id) {
    throw new AppError('Nenhum comerciante associado.', 400, 'MERCHANT_REQUIRED');
  }
  return data.merchant_id;
}

async function getPlanByCode(admin, planCode) {
  const { data, error } = await admin
    .from('subscription_plans')
    .select('*')
    .eq('code', planCode)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    if (isSchemaMissing(error.message)) {
      return null;
    }
    throw new AppError(error.message, 500, 'SUBSCRIPTION_PLAN_LOOKUP_FAILED');
  }
  return data;
}

export async function getActiveSubscription(merchantId) {
  const admin = getAdminOrThrow();
  const now = new Date().toISOString();

  const { data, error } = await admin
    .from('subscriptions')
    .select('*, plan:subscription_plans(*)')
    .eq('merchant_id', merchantId)
    .eq('status', 'active')
    .gt('current_period_end', now)
    .order('current_period_end', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    if (isSchemaMissing(error.message)) {
      return null;
    }
    throw new AppError(error.message, 500, 'SUBSCRIPTION_LOOKUP_FAILED');
  }

  return data;
}

function periodBoundsForPlan(plan, from = new Date()) {
  const months = Number(plan?.interval_months || 1);
  const start = new Date(from);
  const end = new Date(start);
  end.setMonth(end.getMonth() + months);
  return { start, end };
}

function assertCanChangePlan(currentPlanCode, targetPlanCode) {
  const currentTier = planTier(currentPlanCode || 'starter');
  const targetTier = planTier(targetPlanCode);

  if (targetTier < 0) {
    throw new AppError('Plano de assinatura inválido.', 400, 'SUBSCRIPTION_PLAN_INVALID');
  }

  if (targetPlanCode === currentPlanCode) {
    throw new AppError('Este já é o seu plano actual.', 400, 'SUBSCRIPTION_ALREADY_ON_PLAN');
  }

  if (targetTier <= currentTier) {
    throw new AppError(
      'Só é permitido mudar para um plano superior ao actual.',
      403,
      'SUBSCRIPTION_DOWNGRADE_FORBIDDEN',
      { current_plan: currentPlanCode, target_plan: targetPlanCode },
    );
  }
}

/**
 * Atribui automaticamente o plano Starter (grátis) a um comerciante sem assinatura activa.
 */
export async function ensureStarterSubscription(merchantId) {
  if (!merchantId) return null;

  const admin = getAdminOrThrow();
  const existing = await getActiveSubscription(merchantId);
  if (existing) return existing;

  const plan = await getPlanByCode(admin, 'starter');
  if (!plan) return null;

  const { start, end } = periodBoundsForPlan(plan);

  await admin
    .from('subscriptions')
    .update({
      status: 'cancelled',
      cancelled_at: start.toISOString(),
      updated_at: start.toISOString(),
    })
    .eq('merchant_id', merchantId)
    .in('status', ['pending_payment', 'active']);

  const { data: subscription, error } = await admin
    .from('subscriptions')
    .insert({
      merchant_id: merchantId,
      plan_id: plan.id,
      status: 'active',
      amount_aoa: 0,
      currency: 'AOA',
      current_period_start: start.toISOString(),
      current_period_end: end.toISOString(),
      metadata: { plan_code: 'starter', auto_provisioned: true },
    })
    .select('*, plan:subscription_plans(*)')
    .single();

  if (error) {
    if (isSchemaMissing(error.message)) return null;
    throw new AppError(error.message, 500, 'STARTER_PROVISION_FAILED');
  }

  await admin
    .from('merchants')
    .update({
      status: 'active',
      updated_at: start.toISOString(),
      metadata: {
        subscription_plan_code: 'starter',
        subscription_id: subscription.id,
      },
    })
    .eq('id', merchantId);

  await admin.from('subscription_payments').insert({
    subscription_id: subscription.id,
    amount_aoa: 0,
    currency: 'AOA',
    status: 'succeeded',
    provider: 'freemium',
    paid_at: start.toISOString(),
    provider_ref: `starter_${subscription.id}`,
    metadata: { plan_code: 'starter' },
  });

  return subscription;
}

export async function getSubscriptionStatusForUser(user) {
  const role = user?.role;
  if (role === 'superadmin' || role === 'admin') {
    return {
      required: false,
      has_active_subscription: true,
      bypass: true,
      model: 'freemium',
      subscription: null,
      plan: null,
      current_tier: 99,
      upgradeable_plan_codes: [],
    };
  }

  const merchantId = await resolveMerchantIdForUser(user);

  let active;
  try {
    active = await getActiveSubscription(merchantId);
    if (!active) {
      active = await ensureStarterSubscription(merchantId);
    }
  } catch (error) {
    if (isSchemaMissing(error.message)) {
      const plan = formatPlan(FALLBACK_PLANS[0]);
      return {
        required: false,
        has_active_subscription: true,
        bypass: false,
        model: 'freemium',
        merchant_id: merchantId,
        subscription: null,
        plan,
        current_tier: plan.tier,
        upgradeable_plan_codes: PLAN_CODES.filter((c) => planTier(c) > plan.tier),
        note: 'Catálogo freemium em fallback — execute 004/005 no Supabase.',
      };
    }
    throw error;
  }

  if (!active) {
    const plan = formatPlan(FALLBACK_PLANS[0]);
    return {
      required: false,
      has_active_subscription: true,
      bypass: false,
      model: 'freemium',
      merchant_id: merchantId,
      subscription: null,
      plan,
      current_tier: plan.tier,
      upgradeable_plan_codes: PLAN_CODES.filter((c) => planTier(c) > plan.tier),
      note: 'Starter implícito até migrar assinaturas no Supabase.',
    };
  }

  const plan = formatPlan(active.plan);
  const currentTier = plan?.tier ?? 0;

  return {
    required: false,
    has_active_subscription: true,
    bypass: false,
    model: 'freemium',
    merchant_id: merchantId,
    subscription: {
      id: active.id,
      status: active.status,
      amount_aoa: Number(active.amount_aoa),
      currency: active.currency,
      current_period_start: active.current_period_start,
      current_period_end: active.current_period_end,
    },
    plan,
    current_tier: currentTier,
    upgradeable_plan_codes: PLAN_CODES.filter((c) => planTier(c) > currentTier),
  };
}

export async function assertActiveSubscription(user) {
  const status = await getSubscriptionStatusForUser(user);
  if (!status.has_active_subscription) {
    throw new AppError(
      'Active o plano Starter (grátis) ou um plano pago em /assinatura.',
      402,
      'SUBSCRIPTION_REQUIRED',
      { redirect: '/assinatura' },
    );
  }
  return status;
}

async function nextInvoiceNumber(admin) {
  const year = new Date().getFullYear();
  const prefix = `KP-${year}-`;
  const { data, error } = await admin
    .from('subscription_invoices')
    .select('invoice_number')
    .like('invoice_number', `${prefix}%`)
    .order('invoice_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error && isSchemaMissing(error.message)) {
    return `${prefix}${String(Date.now()).slice(-5)}`;
  }

  let seq = 1;
  if (data?.invoice_number) {
    const part = Number(String(data.invoice_number).split('-').pop());
    if (Number.isFinite(part)) seq = part + 1;
  }
  return `${prefix}${String(seq).padStart(5, '0')}`;
}

async function createSubscriptionInvoice(admin, {
  merchantId,
  subscription,
  payment,
  plan,
  user,
  paymentMethod,
}) {
  const invoiceNumber = await nextInvoiceNumber(admin);
  const now = new Date().toISOString();

  const { data: merchant } = await admin
    .from('merchants')
    .select('trade_name, legal_name, email')
    .eq('id', merchantId)
    .maybeSingle();

  const { data: profile } = user?.id
    ? await admin.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
    : { data: null };

  const row = {
    merchant_id: merchantId,
    subscription_id: subscription.id,
    subscription_payment_id: payment?.id || null,
    invoice_number: invoiceNumber,
    plan_code: plan.code,
    plan_name: plan.name,
    amount_aoa: Number(plan.price_aoa || subscription.amount_aoa || 0),
    currency: 'AOA',
    status: 'paid',
    issued_at: now,
    paid_at: now,
    period_start: subscription.current_period_start,
    period_end: subscription.current_period_end,
    customer_name:
      profile?.full_name || merchant?.trade_name || merchant?.legal_name || user?.email || null,
    customer_email: merchant?.email || user?.email || null,
    payment_method: paymentMethod || payment?.provider || 'platform',
    metadata: {
      interval_months: plan.interval_months,
      percent_fee: plan.percent_fee,
      fixed_fee_aoa: plan.fixed_fee_aoa,
    },
  };

  async function persistFallbackInvoice() {
    const fallback = {
      ...row,
      id: payment?.id || `pay-${invoiceNumber}`,
      note: 'Fatura em fallback — execute 006_subscription_invoices.sql no Supabase.',
    };
    if (payment?.id) {
      await admin
        .from('subscription_payments')
        .update({
          metadata: {
            ...(payment.metadata || {}),
            invoice: fallback,
          },
        })
        .eq('id', payment.id);
    }
    return formatInvoice(fallback);
  }

  const { data: invoice, error } = await admin
    .from('subscription_invoices')
    .insert(row)
    .select('*')
    .single();

  if (error) {
    if (isSchemaMissing(error.message)) {
      return persistFallbackInvoice();
    }
    throw new AppError(error.message, 500, 'INVOICE_CREATE_FAILED');
  }

  return formatInvoice(invoice);
}

async function activateSubscriptionRecord(
  admin,
  { merchantId, subscriptionId, plan, user, paymentMethod },
) {
  const { start, end } = periodBoundsForPlan(plan);

  const { data: payment } = await admin
    .from('subscription_payments')
    .select('*')
    .eq('subscription_id', subscriptionId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (payment) {
    await admin
      .from('subscription_payments')
      .update({
        status: 'succeeded',
        paid_at: start.toISOString(),
        provider_ref: `sub_pay_${payment.id}`,
        metadata: {
          ...(payment.metadata || {}),
          payment_method: paymentMethod || 'platform_sandbox',
        },
      })
      .eq('id', payment.id);
  }

  await admin
    .from('subscriptions')
    .update({
      status: 'cancelled',
      cancelled_at: start.toISOString(),
      updated_at: start.toISOString(),
    })
    .eq('merchant_id', merchantId)
    .eq('status', 'active')
    .neq('id', subscriptionId);

  const { data: activated, error: activateError } = await admin
    .from('subscriptions')
    .update({
      status: 'active',
      current_period_start: start.toISOString(),
      current_period_end: end.toISOString(),
      updated_at: start.toISOString(),
    })
    .eq('id', subscriptionId)
    .select('*, plan:subscription_plans(*)')
    .single();

  if (activateError) {
    throw new AppError(activateError.message, 500, 'SUBSCRIPTION_ACTIVATE_FAILED');
  }

  await admin
    .from('merchants')
    .update({
      status: 'active',
      plan_id: null,
      updated_at: start.toISOString(),
      metadata: {
        subscription_plan_code: activated.plan?.code,
        subscription_id: activated.id,
      },
    })
    .eq('id', merchantId);

  let invoice = null;
  const amount = Number(activated.amount_aoa || activated.plan?.price_aoa || 0);
  if (amount > 0) {
    invoice = await createSubscriptionInvoice(admin, {
      merchantId,
      subscription: activated,
      payment,
      plan: activated.plan || plan,
      user,
      paymentMethod: paymentMethod || 'platform_sandbox',
    });
  }

  return {
    activated,
    payment: payment
      ? {
          id: payment.id,
          status: 'succeeded',
          amount_aoa: Number(payment.amount_aoa),
        }
      : null,
    invoice,
  };
}

export async function startSubscriptionCheckout(user, planCode) {
  if (!PLAN_CODES.includes(planCode)) {
    throw new AppError('Plano de assinatura inválido.', 400, 'SUBSCRIPTION_PLAN_INVALID');
  }

  const admin = getAdminOrThrow();
  const merchantId = await resolveMerchantIdForUser(user);

  const plan = await getPlanByCode(admin, planCode);
  if (!plan) {
    throw new AppError(
      'Execute a migration database/migrations/004_subscriptions.sql (ou 005_freemium_pricing.sql) no Supabase SQL Editor.',
      503,
      'SUBSCRIPTIONS_SCHEMA_MISSING',
    );
  }

  let active = await getActiveSubscription(merchantId);
  if (!active) {
    active = await ensureStarterSubscription(merchantId);
  }
  const currentCode = active?.plan?.code || 'starter';
  assertCanChangePlan(currentCode, planCode);

  const isFree = Number(plan.price_aoa || 0) <= 0;
  if (isFree) {
    throw new AppError(
      'O plano Starter é activado automaticamente. Escolha um plano pago para fazer upgrade.',
      400,
      'STARTER_AUTO_ONLY',
    );
  }

  await admin
    .from('subscriptions')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('merchant_id', merchantId)
    .eq('status', 'pending_payment');

  const { data: subscription, error } = await admin
    .from('subscriptions')
    .insert({
      merchant_id: merchantId,
      plan_id: plan.id,
      status: 'pending_payment',
      amount_aoa: plan.price_aoa,
      currency: 'AOA',
      metadata: {
        plan_code: plan.code,
        interval_months: plan.interval_months,
        is_free: false,
      },
    })
    .select('*, plan:subscription_plans(*)')
    .single();

  if (error) {
    throw new AppError(error.message, 500, 'SUBSCRIPTION_CREATE_FAILED');
  }

  const reference = `KP${Date.now().toString().slice(-8)}`;

  const { data: payment, error: payError } = await admin
    .from('subscription_payments')
    .insert({
      subscription_id: subscription.id,
      amount_aoa: plan.price_aoa,
      currency: 'AOA',
      status: 'pending',
      provider: 'platform',
      provider_ref: reference,
      metadata: { plan_code: plan.code, reference },
    })
    .select('*')
    .single();

  if (payError) {
    throw new AppError(payError.message, 500, 'SUBSCRIPTION_PAYMENT_CREATE_FAILED');
  }

  return {
    subscription: {
      id: subscription.id,
      status: subscription.status,
      amount_aoa: Number(subscription.amount_aoa),
      currency: subscription.currency,
      plan: formatPlan(subscription.plan),
    },
    payment: {
      id: payment.id,
      status: payment.status,
      amount_aoa: Number(payment.amount_aoa),
      provider: payment.provider,
      reference,
    },
    activated_immediately: false,
    requires_payment: true,
    note: 'Conclua o pagamento na plataforma para activar o plano e emitir a fatura.',
  };
}

export async function confirmSandboxSubscriptionPayment(
  user,
  subscriptionId,
  { paymentMethod = 'multicaixa_express' } = {},
) {
  const admin = getAdminOrThrow();
  const merchantId = await resolveMerchantIdForUser(user);

  const { data: subscription, error } = await admin
    .from('subscriptions')
    .select('*, plan:subscription_plans(*)')
    .eq('id', subscriptionId)
    .eq('merchant_id', merchantId)
    .maybeSingle();

  if (error) {
    throw new AppError(error.message, 500, 'SUBSCRIPTION_LOOKUP_FAILED');
  }
  if (!subscription) {
    throw new AppError('Assinatura não encontrada.', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  if (subscription.status === 'active') {
    return {
      subscription: {
        id: subscription.id,
        status: subscription.status,
        current_period_end: subscription.current_period_end,
        plan: formatPlan(subscription.plan),
      },
      already_active: true,
    };
  }
  if (subscription.status !== 'pending_payment') {
    throw new AppError('Esta assinatura não pode ser confirmada.', 400, 'SUBSCRIPTION_INVALID_STATE');
  }

  const active = await getActiveSubscription(merchantId);
  assertCanChangePlan(active?.plan?.code || 'starter', subscription.plan?.code);

  const { activated, payment, invoice } = await activateSubscriptionRecord(admin, {
    merchantId,
    subscriptionId,
    plan: subscription.plan,
    user,
    paymentMethod,
  });

  return {
    subscription: {
      id: activated.id,
      status: activated.status,
      amount_aoa: Number(activated.amount_aoa),
      currency: activated.currency,
      current_period_start: activated.current_period_start,
      current_period_end: activated.current_period_end,
      plan: formatPlan(activated.plan),
    },
    payment,
    invoice,
  };
}

async function listInvoicesFromPaymentsFallback(admin, merchantId) {
  const { data: subs } = await admin
    .from('subscriptions')
    .select('id')
    .eq('merchant_id', merchantId);

  const ids = (subs || []).map((s) => s.id);
  if (!ids.length) return [];

  const { data: payments } = await admin
    .from('subscription_payments')
    .select('*')
    .in('subscription_id', ids)
    .eq('status', 'succeeded')
    .order('created_at', { ascending: false });

  return (payments || [])
    .map((p) => p.metadata?.invoice)
    .filter(Boolean)
    .map(formatInvoice);
}

export async function listSubscriptionInvoicesForUser(user) {
  const admin = getAdminOrThrow();
  const merchantId = await resolveMerchantIdForUser(user);

  const { data, error } = await admin
    .from('subscription_invoices')
    .select('*')
    .eq('merchant_id', merchantId)
    .order('issued_at', { ascending: false });

  if (error) {
    if (isSchemaMissing(error.message)) {
      return listInvoicesFromPaymentsFallback(admin, merchantId);
    }
    throw new AppError(error.message, 500, 'INVOICE_LIST_FAILED');
  }

  return (data || []).map(formatInvoice);
}

export async function getSubscriptionInvoiceForUser(user, invoiceId) {
  const admin = getAdminOrThrow();
  const merchantId = await resolveMerchantIdForUser(user);

  const { data, error } = await admin
    .from('subscription_invoices')
    .select('*')
    .eq('id', invoiceId)
    .eq('merchant_id', merchantId)
    .maybeSingle();

  if (error) {
    if (isSchemaMissing(error.message)) {
      const fallbacks = await listInvoicesFromPaymentsFallback(admin, merchantId);
      const found = fallbacks.find((inv) => inv.id === invoiceId || inv.invoice_number === invoiceId);
      if (!found) {
        throw new AppError('Fatura não encontrada.', 404, 'INVOICE_NOT_FOUND');
      }
      return found;
    }
    throw new AppError(error.message, 500, 'INVOICE_LOOKUP_FAILED');
  }
  if (!data) {
    throw new AppError('Fatura não encontrada.', 404, 'INVOICE_NOT_FOUND');
  }

  return formatInvoice(data);
}

export async function getPlatformFeeForMerchant(merchantId) {
  const admin = getAdminOrThrow();
  let active = await getActiveSubscription(merchantId);
  if (!active) {
    active = await ensureStarterSubscription(merchantId);
  }

  if (active?.plan) {
    return {
      percent_fee: Number(active.plan.percent_fee || 2.5),
      fixed_fee_aoa: Number(active.plan.fixed_fee_aoa || 50),
      source: 'subscription_plan',
      plan_code: active.plan.code,
    };
  }

  const { data: fee } = await admin
    .from('fee_configs')
    .select('*')
    .eq('code', 'platform_default')
    .eq('is_active', true)
    .maybeSingle();

  return {
    percent_fee: Number(fee?.percent_fee ?? 2.5),
    fixed_fee_aoa: Number(fee?.fixed_fee_aoa ?? 50),
    source: 'fee_configs',
    plan_code: 'starter',
  };
}

export function calculatePlatformFee(amount, fee) {
  const base = Number(amount || 0);
  const percentPart = (base * Number(fee.percent_fee || 0)) / 100;
  const total = Number((percentPart + Number(fee.fixed_fee_aoa || 0)).toFixed(2));
  return {
    amount_aoa: base,
    percent_fee: Number(fee.percent_fee || 0),
    fixed_fee_aoa: Number(fee.fixed_fee_aoa || 0),
    fee_aoa: total,
    net_aoa: Number((base - total).toFixed(2)),
    source: fee.source,
    plan_code: fee.plan_code,
  };
}
