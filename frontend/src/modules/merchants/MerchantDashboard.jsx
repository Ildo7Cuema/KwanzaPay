import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import StatCard from '../../components/StatCard';
import ValueIntro from '../../components/ValueIntro';
import { apiRequest } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';

function formatAoa(value) {
  return `${Number(value || 0).toLocaleString('pt-AO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} AOA`;
}

const STATUS_LABEL = {
  created: 'Criado',
  pending: 'Pendente',
  processing: 'A processar',
  succeeded: 'Aprovado',
  failed: 'Rejeitado',
  cancelled: 'Cancelado',
  expired: 'Expirado',
  refunded: 'Reembolsado',
};

export default function MerchantDashboard() {
  const token = useAuthStore((s) => s.token);

  const paymentsQuery = useQuery({
    queryKey: ['merchant-payments'],
    queryFn: async () => (await apiRequest('/payments', { token })).data,
  });

  const payments = paymentsQuery.data || [];
  const succeeded = payments.filter((p) => p.status === 'succeeded');
  const pending = payments.filter((p) => ['pending', 'processing', 'created'].includes(p.status));
  const volume = succeeded.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          Painel do comerciante
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-navy/60 dark:text-white/60">
          Acompanhe os pagamentos recebidos através do gateway KwanzaPay.
        </p>
      </div>

      <ValueIntro
        title="O que o KwanzaPay faz pelo seu negócio"
        subtitle="Os pagamentos criados via API (chaves sk_test_) aparecem aqui após o checkout sandbox."
        points={[
          {
            title: 'Receber com uma integração',
            text: 'As suas aplicações usam uma API única para criar pagamentos em AOA.',
          },
          {
            title: 'Acompanhar estados',
            text: 'Veja criados, pendentes, aprovados e rejeitados em tempo quase real.',
          },
          {
            title: 'Checkout hospedado',
            text: 'Cada pagamento gera um link /pay/{id} para o cliente concluir a operação.',
          },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Volume aprovado" value={formatAoa(volume)} />
        <StatCard label="Pendentes" value={String(pending.length)} />
        <StatCard label="Aprovados" value={String(succeeded.length)} />
        <StatCard label="Total de operações" value={String(payments.length)} />
      </div>

      <div className="rounded-xl border border-navy/10 bg-white dark:border-white/10 dark:bg-[#121a2f]">
        <div className="border-b border-navy/10 px-5 py-4 dark:border-white/10">
          <h2 className="font-display text-lg font-semibold">Pagamentos recentes</h2>
        </div>

        {paymentsQuery.isLoading ? (
          <div className="h-32 animate-pulse bg-surface dark:bg-navy/40" />
        ) : payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-navy/60 dark:text-white/60">
            Ainda não há pagamentos. Crie um com a API usando a secret key da aplicação.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-navy/10 text-navy/50 dark:border-white/10 dark:text-white/50">
                <tr>
                  <th className="px-4 py-3 font-medium">Referência</th>
                  <th className="px-4 py-3 font-medium">Valor</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Checkout</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-navy/5 dark:border-white/5">
                    <td className="px-4 py-3">
                      <p className="font-medium">{payment.reference || payment.id.slice(0, 8)}</p>
                      <p className="text-xs text-navy/50 dark:text-white/50">
                        {payment.description || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3">{formatAoa(payment.amount)}</td>
                    <td className="px-4 py-3">{STATUS_LABEL[payment.status] || payment.status}</td>
                    <td className="px-4 py-3">
                      {payment.checkout_url ? (
                        <Link className="text-brand hover:underline" to={`/pay/${payment.id}`}>
                          Abrir
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
