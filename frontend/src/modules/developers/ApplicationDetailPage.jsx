import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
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

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('1500');
  const [description, setDescription] = useState('Pagamento sandbox de teste');
  const [lastCheckout, setLastCheckout] = useState(null);
  const [formError, setFormError] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['application', id],
    queryFn: async () => {
      const result = await apiRequest(`/applications/${id}`, { token });
      return result.data;
    },
  });

  const paymentsQuery = useQuery({
    queryKey: ['application-payments', id],
    queryFn: async () => {
      const result = await apiRequest('/payments?limit=20', { token });
      return (result.data || []).filter((payment) => payment.application_id === id);
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: () =>
      apiRequest('/payments/sandbox', {
        method: 'POST',
        token,
        body: {
          application_id: id,
          amount: Number(amount),
          currency: 'AOA',
          description,
          reference: `TEST-${Date.now().toString().slice(-6)}`,
        },
      }),
    onSuccess: (result) => {
      setFormError('');
      setLastCheckout(result.data);
      queryClient.invalidateQueries({ queryKey: ['application-payments', id] });
      queryClient.invalidateQueries({ queryKey: ['merchant-payments'] });
      navigate(`/pay/${result.data.id}`);
    },
    onError: (err) => setFormError(err.message),
  });

  if (isLoading) {
    return <div className="h-40 animate-pulse rounded-xl bg-white dark:bg-[#121a2f]" />;
  }

  if (error) {
    return <p className="text-danger">{error.message}</p>;
  }

  return (
    <div className="space-y-6">
      <Link
        to="/developers"
        className="inline-flex items-center gap-2 text-sm text-navy/60 hover:text-brand dark:text-white/60"
      >
        <ArrowLeft size={16} />
        Voltar às aplicações
      </Link>

      <div>
        <h1 className="font-display text-2xl font-semibold">{data.name}</h1>
        <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
          {data.description || 'Sem descrição'} · Estado: {data.status}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f]">
          <h2 className="font-medium">Configuração</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-navy/50 dark:text-white/50">Website</dt>
              <dd>{data.website_url || '—'}</dd>
            </div>
            <div>
              <dt className="text-navy/50 dark:text-white/50">URL de retorno</dt>
              <dd>{data.return_url || '—'}</dd>
            </div>
            <div>
              <dt className="text-navy/50 dark:text-white/50">Criada em</dt>
              <dd>{new Date(data.created_at).toLocaleString('pt-AO')}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f]">
          <h2 className="font-medium">API Keys activas</h2>
          <div className="mt-4 space-y-3">
            {(data.api_keys || []).length === 0 ? (
              <p className="text-sm text-navy/60 dark:text-white/60">Sem chaves activas.</p>
            ) : (
              data.api_keys.map((key) => (
                <div
                  key={key.id}
                  className="rounded-lg bg-surface px-3 py-3 text-sm dark:bg-navy/40"
                >
                  <p className="font-medium capitalize">
                    {key.environment} · {key.key_type}
                  </p>
                  <p className="mt-1 font-mono text-xs break-all">{key.key_prefix}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f]">
        <h2 className="font-medium">Criar pagamento sandbox</h2>
        <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
          Gera um pagamento de teste e abre o checkout hospedado em /pay/{'{id}'}.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Valor (AOA)</span>
            <input
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 outline-none ring-brand focus:ring-2 dark:border-white/15 dark:bg-navy/40"
            />
          </label>
          <label className="block space-y-1.5 text-sm sm:col-span-2">
            <span className="font-medium">Descrição</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 outline-none ring-brand focus:ring-2 dark:border-white/15 dark:bg-navy/40"
            />
          </label>
        </div>

        {formError ? <p className="mt-3 text-sm text-danger">{formError}</p> : null}

        {lastCheckout ? (
          <div className="mt-4 rounded-lg border border-success/25 bg-success/5 px-4 py-3 text-sm">
            Pagamento criado · {formatAoa(lastCheckout.amount)} ·{' '}
            <Link className="inline-flex items-center gap-1 text-brand hover:underline" to={`/pay/${lastCheckout.id}`}>
              Abrir checkout
              <ExternalLink size={14} />
            </Link>
          </div>
        ) : null}

        <button
          type="button"
          disabled={createPaymentMutation.isPending || !Number(amount)}
          onClick={() => createPaymentMutation.mutate()}
          className="mt-4 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {createPaymentMutation.isPending ? 'A criar…' : 'Criar e ir ao checkout'}
        </button>
      </div>

      <div className="rounded-xl border border-navy/10 bg-white dark:border-white/10 dark:bg-[#121a2f]">
        <div className="border-b border-navy/10 px-5 py-4 dark:border-white/10">
          <h2 className="font-display text-lg font-semibold">Pagamentos desta aplicação</h2>
        </div>
        {paymentsQuery.isLoading ? (
          <div className="h-24 animate-pulse bg-surface dark:bg-navy/40" />
        ) : (paymentsQuery.data || []).length === 0 ? (
          <p className="p-6 text-sm text-navy/60 dark:text-white/60">Ainda sem pagamentos.</p>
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
                {paymentsQuery.data.map((payment) => (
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
                      <Link className="text-brand hover:underline" to={`/pay/${payment.id}`}>
                        Abrir
                      </Link>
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
