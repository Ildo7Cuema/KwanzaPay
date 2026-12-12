import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FileText, Printer, UserRound } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { getRoleLabel } from '../../lib/roles';

function formatAoa(value) {
  return `${Number(value || 0).toLocaleString('pt-AO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} AOA`;
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('pt-AO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ProfilePage() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const statusQuery = useQuery({
    queryKey: ['subscription-me'],
    queryFn: async () => (await apiRequest('/subscriptions/me', { token })).data,
    enabled: Boolean(token),
  });

  const invoicesQuery = useQuery({
    queryKey: ['subscription-invoices'],
    queryFn: async () => (await apiRequest('/subscriptions/invoices', { token })).data,
    enabled: Boolean(token),
  });

  const plan = statusQuery.data?.plan;
  const invoices = invoicesQuery.data || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Perfil</h1>
        <p className="mt-1 text-sm text-navy/55 dark:text-white/55">
          Dados da conta e faturas de assinatura.
        </p>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f]">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-brand/10 p-3 text-brand">
            <UserRound size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold">
              {user?.full_name || user?.email?.split('@')[0] || 'Utilizador'}
            </h2>
            <p className="mt-1 text-sm text-navy/60 dark:text-white/60">{user?.email}</p>
            <p className="mt-1 text-sm text-navy/50 dark:text-white/50">
              {getRoleLabel(user?.role)}
              {plan ? ` · Plano ${plan.name}` : ''}
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Faturas</h2>
          <Link to="/assinatura" className="text-sm font-medium text-brand hover:underline">
            Ver planos
          </Link>
        </div>

        {invoicesQuery.isLoading ? (
          <div className="h-32 animate-pulse rounded-2xl bg-white dark:bg-[#121a2f]" />
        ) : invoices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/15 px-5 py-10 text-center text-sm text-navy/55 dark:border-white/15 dark:text-white/55">
            Ainda não há faturas. Ao assinar um plano pago, a fatura aparece aqui.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-navy/10 bg-white dark:border-white/10 dark:bg-[#121a2f]">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-navy/[0.03] text-xs uppercase tracking-wide text-navy/50 dark:bg-white/[0.03] dark:text-white/50">
                <tr>
                  <th className="px-4 py-3 font-medium">Fatura</th>
                  <th className="px-4 py-3 font-medium">Plano</th>
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Valor</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-t border-navy/5 dark:border-white/5"
                  >
                    <td className="px-4 py-3 font-medium">{inv.invoice_number}</td>
                    <td className="px-4 py-3 text-navy/70 dark:text-white/70">{inv.plan_name}</td>
                    <td className="px-4 py-3 text-navy/70 dark:text-white/70">
                      {formatDate(inv.paid_at || inv.issued_at)}
                    </td>
                    <td className="px-4 py-3">{formatAoa(inv.amount_aoa)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/perfil/faturas/${inv.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand hover:bg-brand/5"
                      >
                        <FileText size={14} />
                        Ver / imprimir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function InvoicePrintActions({ onPrint }) {
  return (
    <button
      type="button"
      onClick={onPrint}
      className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90"
    >
      <Printer size={16} />
      Imprimir
    </button>
  );
}
