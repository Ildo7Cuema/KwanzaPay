import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { apiRequest } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';

function formatAoa(value) {
  return `${Number(value || 0).toLocaleString('pt-AO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} AOA`;
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('pt-AO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const METHOD_LABELS = {
  multicaixa_express: 'Multicaixa Express',
  referencia: 'Referência Multicaixa',
  platform_sandbox: 'Pagamento na plataforma',
  platform: 'Pagamento na plataforma',
};

export default function InvoicePage() {
  const { id } = useParams();
  const token = useAuthStore((s) => s.token);

  const invoiceQuery = useQuery({
    queryKey: ['subscription-invoice', id],
    queryFn: async () => (await apiRequest(`/subscriptions/invoices/${id}`, { token })).data,
    enabled: Boolean(token && id),
  });

  const inv = invoiceQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/perfil"
          className="inline-flex items-center gap-2 text-sm font-medium text-navy/70 hover:text-brand dark:text-white/70"
        >
          <ArrowLeft size={16} />
          Voltar ao perfil
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90"
        >
          <Printer size={16} />
          Imprimir fatura
        </button>
      </div>

      {invoiceQuery.isLoading ? (
        <div className="h-80 animate-pulse rounded-2xl bg-white dark:bg-[#121a2f]" />
      ) : invoiceQuery.isError ? (
        <div className="rounded-xl border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger">
          {invoiceQuery.error.message}
        </div>
      ) : inv ? (
        <article className="invoice-sheet mx-auto max-w-3xl rounded-2xl border border-navy/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#121a2f] sm:p-8 print:max-w-none print:rounded-none print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-navy/10 pb-5 dark:border-white/10">
            <div>
              <BrandLogo size={40} className="text-xl" />
              <p className="mt-2 text-sm text-navy/55 dark:text-white/55">
                Gateway de Pagamentos · Angola
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium uppercase tracking-wide text-navy/45 dark:text-white/45">
                Fatura
              </p>
              <p className="mt-1 font-display text-xl font-semibold">{inv.invoice_number}</p>
              <p className="mt-1 text-sm text-success">Paga</p>
            </div>
          </header>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-navy/45 dark:text-white/45">
                Cliente
              </p>
              <p className="mt-1 font-medium">{inv.customer_name || '—'}</p>
              <p className="text-sm text-navy/60 dark:text-white/60">{inv.customer_email || '—'}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-medium uppercase tracking-wide text-navy/45 dark:text-white/45">
                Emitida
              </p>
              <p className="mt-1 text-sm">{formatDate(inv.issued_at)}</p>
              <p className="mt-2 text-xs font-medium uppercase tracking-wide text-navy/45 dark:text-white/45">
                Paga em
              </p>
              <p className="mt-1 text-sm">{formatDate(inv.paid_at)}</p>
            </div>
          </div>

          <div className="mt-8 overflow-hidden rounded-xl border border-navy/10 dark:border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy/[0.04] text-xs uppercase tracking-wide text-navy/50 dark:bg-white/[0.04] dark:text-white/50">
                <tr>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 font-medium">Período</th>
                  <th className="px-4 py-3 text-right font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-navy/5 dark:border-white/5">
                  <td className="px-4 py-4">
                    <p className="font-medium">Assinatura {inv.plan_name}</p>
                    <p className="mt-1 text-xs text-navy/55 dark:text-white/55">
                      Método:{' '}
                      {METHOD_LABELS[inv.payment_method] || inv.payment_method || 'Plataforma'}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-navy/70 dark:text-white/70">
                    {inv.period_start ? formatDate(inv.period_start) : '—'}
                    <br />
                    até {inv.period_end ? formatDate(inv.period_end) : '—'}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold">
                    {formatAoa(inv.amount_aoa)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-end">
            <div className="min-w-[200px] rounded-xl bg-surface px-4 py-3 dark:bg-navy/50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-navy/60 dark:text-white/60">Total</span>
                <span className="font-display text-lg font-semibold text-brand">
                  {formatAoa(inv.amount_aoa)}
                </span>
              </div>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-navy/45 dark:text-white/45">
            Documento gerado pela plataforma KwanzaPay · {inv.invoice_number}
          </p>
        </article>
      ) : null}
    </div>
  );
}
