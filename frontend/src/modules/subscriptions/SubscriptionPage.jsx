import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Lock, Sparkles, Wallet } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import PlanPaymentModal from './PlanPaymentModal';
import Button from '../../components/Button';

const HIGHLIGHT_CODE = 'profissional';

function formatAoa(value, { compact = false } = {}) {
  return `${Number(value || 0).toLocaleString('pt-AO', {
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 0 : 2,
  })} AOA`;
}

function periodSuffix(plan) {
  if (plan.is_free) return null;
  if (plan.interval_months === 1) return '/ mês';
  if (plan.interval_months === 3) return '/ trimestre';
  if (plan.interval_months === 6) return '/ semestre';
  if (plan.interval_months === 12) return '/ ano';
  return ` / ${plan.interval_months} meses`;
}

export default function SubscriptionPage() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState('starter');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [payPlan, setPayPlan] = useState(null);
  const [modalError, setModalError] = useState('');

  const plansQuery = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: async () => apiRequest('/subscriptions/plans'),
  });

  const statusQuery = useQuery({
    queryKey: ['subscription-me'],
    queryFn: async () => (await apiRequest('/subscriptions/me', { token })).data,
    enabled: Boolean(token),
  });

  const plans = plansQuery.data?.data || [];
  const status = statusQuery.data;
  const currentTier = Number(status?.current_tier ?? status?.plan?.tier ?? 0);
  const upgradeable = new Set(status?.upgradeable_plan_codes || []);

  useEffect(() => {
    if (!plans.length) return;
    const currentCode = status?.plan?.code;
    if (currentCode && plans.some((p) => p.code === currentCode)) {
      setSelected(currentCode);
      return;
    }
    if (!plans.some((p) => p.code === selected)) {
      setSelected(plans[0].code);
    }
  }, [plans, status?.plan?.code, selected]);

  const payMutation = useMutation({
    mutationFn: async ({ planCode, paymentMethod }) => {
      const started = await apiRequest('/subscriptions/checkout', {
        method: 'POST',
        token,
        body: { planCode },
      });
      const confirmed = await apiRequest(
        `/subscriptions/${started.data.subscription.id}/confirm-sandbox`,
        {
          method: 'POST',
          token,
          body: { paymentMethod },
        },
      );
      return confirmed.data;
    },
    onSuccess: async (data) => {
      setPayPlan(null);
      setModalError('');
      const inv = data.invoice?.invoice_number
        ? ` Fatura ${data.invoice.invoice_number}.`
        : '';
      setSuccess(`Plano ${data.subscription?.plan?.name || ''} activo.${inv}`);
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['subscription-me'] });
      await queryClient.invalidateQueries({ queryKey: ['subscription-invoices'] });
      window.setTimeout(() => {
        if (data.invoice?.id) {
          navigate(`/perfil/faturas/${data.invoice.id}`);
        } else {
          navigate(user?.role === 'merchant' ? '/comerciante' : '/developers');
        }
      }, 900);
    },
    onError: (err) => {
      setModalError(err.message);
    },
  });

  function handleChoose(plan) {
    setError('');
    setSuccess('');
    setSelected(plan.code);

    if (status?.plan?.code === plan.code) return;

    if (plan.is_free) {
      setError('O Starter já fica activo automaticamente. Escolha um plano pago para upgrade.');
      return;
    }

    const tier = Number(plan.tier ?? 0);
    if (tier <= currentTier || (upgradeable.size && !upgradeable.has(plan.code))) {
      setError('Só pode mudar para um plano superior ao actual.');
      return;
    }

    setModalError('');
    setPayPlan(plan);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Planos</h1>
          <p className="mt-1 text-sm text-navy/55 dark:text-white/55">
            Escolha um plano superior. Faturas em{' '}
            <Link to="/perfil" className="text-brand hover:underline">
              Perfil
            </Link>
            .
          </p>
        </div>
        {status?.plan ? (
          <p className="text-sm text-navy/60 dark:text-white/60">
            Actual:{' '}
            <span className="font-medium text-navy dark:text-white">{status.plan.name}</span>
            <span className="text-navy/40 dark:text-white/40">
              {' '}
              · {status.plan.percent_fee}% +{' '}
              {formatAoa(status.plan.fixed_fee_aoa, { compact: true })}
            </span>
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-xl border border-success/25 bg-success/5 px-4 py-3 text-sm text-success">
          {success}
        </div>
      ) : null}

      {plansQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-[340px] animate-pulse rounded-2xl bg-white dark:bg-[#121a2f]"
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {plans.map((plan, index) => {
            const isSelected = selected === plan.code;
            const isCurrent = status?.plan?.code === plan.code;
            const isHighlight = plan.code === HIGHLIGHT_CODE;
            const tier = Number(plan.tier ?? 0);
            const locked =
              !isCurrent &&
              !plan.is_free &&
              (tier <= currentTier || (upgradeable.size > 0 && !upgradeable.has(plan.code)));
            const period = periodSuffix(plan);

            return (
              <article
                key={plan.code}
                onClick={() => !locked && setSelected(plan.code)}
                style={{ animationDelay: `${index * 60}ms` }}
                aria-current={isCurrent ? 'true' : undefined}
                className={[
                  'plan-card group relative flex flex-col overflow-hidden rounded-2xl border p-5',
                  'transition-all duration-300 ease-out',
                  locked
                    ? 'cursor-not-allowed opacity-55'
                    : 'cursor-pointer hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(16,27,53,0.45)]',
                  isSelected && !locked
                    ? 'border-brand bg-gradient-to-b from-brand/[0.09] to-transparent shadow-[0_16px_36px_-18px_rgba(37,99,235,0.55)] ring-2 ring-brand/70'
                    : 'border-navy/10 bg-white dark:border-white/10 dark:bg-[#121a2f]',
                  isHighlight && !isSelected && !locked
                    ? 'border-brand/35 dark:border-brand/40'
                    : '',
                ].join(' ')}
              >
                <div
                  className={[
                    'pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-brand transition-transform duration-300',
                    !locked ? 'group-hover:scale-x-100' : '',
                    isSelected && !locked ? 'scale-x-100' : '',
                  ].join(' ')}
                />

                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-navy/[0.06] px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-navy/55 dark:bg-white/10 dark:text-white/55">
                    {plan.billing_period_label}
                  </span>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {plan.is_free ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-success/10 px-2 py-1 text-[11px] font-semibold text-success">
                        <Sparkles size={12} /> Grátis
                      </span>
                    ) : null}
                    {isHighlight ? (
                      <span className="rounded-md bg-brand px-2 py-1 text-[11px] font-semibold text-white">
                        Popular
                      </span>
                    ) : null}
                    {isCurrent ? (
                      <span className="rounded-md bg-navy/90 px-2 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-navy">
                        Actual
                      </span>
                    ) : null}
                    {locked ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-navy/10 px-2 py-1 text-[11px] font-semibold text-navy/60 dark:bg-white/10 dark:text-white/60">
                        <Lock size={11} /> Inferior
                      </span>
                    ) : null}
                  </div>
                </div>

                <h2 className="mt-4 font-display text-xl font-semibold tracking-tight">
                  {plan.name}
                </h2>

                <div className="mt-4 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <p className="font-display text-3xl font-semibold tracking-tight text-brand">
                    {Number(plan.price_aoa || 0).toLocaleString('pt-AO', {
                      maximumFractionDigits: 0,
                    })}
                  </p>
                  <span className="text-sm text-navy/50 dark:text-white/50">
                    AOA
                    {period ? (
                      <span className="text-navy/40 dark:text-white/40">{period}</span>
                    ) : null}
                  </span>
                </div>

                {!plan.is_free && plan.interval_months > 1 ? (
                  <p className="mt-1 text-xs text-navy/45 dark:text-white/45">
                    Equiv. {formatAoa(plan.monthly_equivalent_aoa, { compact: true })} / mês
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-navy/45 dark:text-white/45">
                    {plan.is_free ? 'Sem mensalidade' : 'Cobrança mensal'}
                  </p>
                )}

                <ul className="mt-5 flex-1 space-y-2.5 text-sm text-navy/70 dark:text-white/70">
                  <li className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-success" />
                    <span>
                      Comissão{' '}
                      <strong className="font-semibold text-navy dark:text-white">
                        {plan.percent_fee}% + {formatAoa(plan.fixed_fee_aoa, { compact: true })}
                      </strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-success" />
                    API, checkout e painéis
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-success" />
                    {plan.is_free
                      ? 'Activação automática'
                      : `${plan.interval_months} ${plan.interval_months === 1 ? 'mês' : 'meses'} de validade`}
                  </li>
                </ul>

                <Button
                  disabled={isCurrent || locked || plan.is_free || payMutation.isPending}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChoose(plan);
                  }}
                  icon={
                    isCurrent
                      ? Check
                      : plan.is_free
                        ? Sparkles
                        : locked
                          ? Lock
                          : Wallet
                  }
                  loading={payMutation.isPending && payPlan?.code === plan.code}
                  iconSize={locked ? 14 : 16}
                  className={[
                    'mt-6 h-11 w-full active:scale-[0.98]',
                    'disabled:opacity-55',
                    !locked && !isCurrent && !plan.is_free
                      ? 'rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand/90'
                      : 'rounded-xl bg-navy/[0.06] text-sm font-semibold text-navy dark:bg-white/10 dark:text-white',
                  ].join(' ')}
                >
                  {isCurrent
                    ? 'Plano actual'
                    : plan.is_free
                      ? 'Incluído'
                      : locked
                        ? 'Indisponível'
                        : 'Escolher plano'}
                </Button>
              </article>
            );
          })}
        </div>
      )}

      <PlanPaymentModal
        open={Boolean(payPlan)}
        plan={payPlan}
        loading={payMutation.isPending}
        error={modalError}
        onClose={() => {
          if (payMutation.isPending) return;
          setPayPlan(null);
          setModalError('');
        }}
        onConfirm={({ paymentMethod }) => {
          if (!payPlan) return;
          payMutation.mutate({ planCode: payPlan.code, paymentMethod });
        }}
      />
    </div>
  );
}
