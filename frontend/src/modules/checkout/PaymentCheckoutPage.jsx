import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock3,
  ArrowRight,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import Button from '../../components/Button';
import { apiRequest } from '../../services/api';

const OUTCOMES = [
  { id: 'succeeded', label: 'Simular aprovação', icon: CheckCircle2 },
  { id: 'pending', label: 'Simular pendente', icon: Clock3 },
  { id: 'failed', label: 'Simular rejeição', icon: XCircle },
];

function formatAoa(value) {
  return `${Number(value).toLocaleString('pt-AO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} AOA`;
}

function StatusPanel({ payment }) {
  const map = {
    succeeded: {
      icon: CheckCircle2,
      title: 'Pagamento aprovado',
      tone: 'text-success',
      panel: 'border-success/25 bg-success/5',
    },
    pending: {
      icon: Clock3,
      title: 'Pagamento pendente',
      tone: 'text-warning',
      panel: 'border-warning/30 bg-warning/10',
    },
    failed: {
      icon: XCircle,
      title: 'Pagamento rejeitado',
      tone: 'text-danger',
      panel: 'border-danger/25 bg-danger/5',
    },
    cancelled: {
      icon: XCircle,
      title: 'Pagamento cancelado',
      tone: 'text-danger',
      panel: 'border-danger/25 bg-danger/5',
    },
    expired: {
      icon: Clock3,
      title: 'Pagamento expirado',
      tone: 'text-warning',
      panel: 'border-warning/30 bg-warning/10',
    },
  };

  const config = map[payment.status];
  if (!config) return null;
  const Icon = config.icon;

  return (
    <div className={`rounded-xl border p-5 ${config.panel}`}>
      <Icon className={`${config.tone} mx-auto`} size={42} />
      <h2 className="mt-3 text-center font-display text-lg font-semibold">{config.title}</h2>
      <p className="mt-2 text-center text-sm text-navy/60 dark:text-white/60">
        Referência {payment.reference || payment.id.slice(0, 8)} · {formatAoa(payment.amount)}
      </p>
    </div>
  );
}

export default function PaymentCheckoutPage() {
  const { paymentId } = useParams();
  const [simulate, setSimulate] = useState('succeeded');

  const paymentQuery = useQuery({
    queryKey: ['checkout-payment', paymentId],
    queryFn: async () => (await apiRequest(`/payments/${paymentId}`)).data,
  });

  const confirmMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/payments/${paymentId}/confirm`, {
        method: 'POST',
        body: { simulate },
      }),
    onSuccess: () => paymentQuery.refetch(),
  });

  const payment = paymentQuery.data;
  const isFinal =
    payment &&
    ['succeeded', 'failed', 'cancelled', 'expired', 'refunded'].includes(payment.status);
  const canPay = payment && ['created', 'pending'].includes(payment.status);

  return (
    <div className="relative min-h-screen overflow-hidden bg-navy text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(37,99,235,0.3),transparent_45%),linear-gradient(160deg,#101b35,#0b1224)]" />

      <div className="relative mx-auto flex min-h-screen max-w-lg items-center px-4 py-10">
        <div className="w-full rounded-2xl border border-white/10 bg-white p-6 text-navy shadow-2xl dark:bg-[#121a2f] dark:text-white">
          <BrandLogo size={40} className="text-lg" />
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-brand">
            Checkout KwanzaPay
          </p>

          {paymentQuery.isLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-brand" size={36} />
            </div>
          ) : paymentQuery.isError ? (
            <p className="mt-6 text-sm text-danger">{paymentQuery.error.message}</p>
          ) : (
            <>
              <h1 className="mt-3 font-display text-xl font-semibold">
                {payment.description || 'Pagamento'}
              </h1>
              <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
                Ambiente {payment.environment} · Ref. {payment.reference || '—'}
              </p>

              <div className="mt-6 rounded-xl bg-surface px-4 py-5 dark:bg-navy/40">
                <p className="text-sm text-navy/60 dark:text-white/60">Valor a pagar</p>
                <p className="font-display text-3xl font-semibold tracking-tight">
                  {formatAoa(payment.amount)}
                </p>
              </div>

              {isFinal ? (
                <div className="mt-6">
                  <StatusPanel payment={payment} />
                </div>
              ) : null}

              {canPay ? (
                <>
                  {payment.status === 'pending' ? (
                    <div className="mt-6">
                      <StatusPanel payment={payment} />
                    </div>
                  ) : null}

                  <div className="mt-6 space-y-2">
                    <p className="text-sm font-medium">Método de pagamento</p>
                    <div className="rounded-lg border border-brand bg-brand/5 px-4 py-3 text-sm">
                      Sandbox — simular pagamento
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium">Resultado a simular</p>
                    {OUTCOMES.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSimulate(item.id)}
                          className={`inline-flex w-full items-center gap-2.5 rounded-lg border px-4 py-2.5 text-left text-sm ${
                            simulate === item.id
                              ? 'border-brand bg-brand/5'
                              : 'border-navy/10 dark:border-white/10'
                          }`}
                        >
                          <Icon size={16} className="shrink-0 text-brand" strokeWidth={1.75} />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  {confirmMutation.isError ? (
                    <p className="mt-3 text-sm text-danger">{confirmMutation.error.message}</p>
                  ) : null}

                  <Button
                    variant="primary"
                    className="mt-6 w-full rounded-lg"
                    icon={payment.status === 'pending' ? RefreshCw : ArrowRight}
                    loading={confirmMutation.isPending}
                    disabled={confirmMutation.isPending}
                    onClick={() => confirmMutation.mutate()}
                  >
                    {confirmMutation.isPending
                      ? 'A processar…'
                      : payment.status === 'pending'
                        ? 'Tentar novamente'
                        : 'Continuar'}
                  </Button>
                </>
              ) : null}

              <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-navy/50 dark:text-white/50">
                <ShieldCheck size={14} />
                Pagamento seguro · sem dados de cartão
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
