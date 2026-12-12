import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Percent, Users, Settings2 } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import StatCard from '../../components/StatCard';
import ValueIntro from '../../components/ValueIntro';
import { ROLE_LABELS } from '../../lib/roles';

const feeSchema = z.object({
  percent_fee: z.coerce.number().min(0).max(100),
  fixed_fee_aoa: z.coerce.number().min(0),
  min_fee_aoa: z.coerce.number().min(0),
  notes: z.string().max(1000).optional(),
});

export default function AdminDashboard() {
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('overview');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const overviewQuery = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await apiRequest('/admin/overview', { token })).data,
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await apiRequest('/admin/users', { token })).data,
    enabled: tab === 'users',
  });

  const feesQuery = useQuery({
    queryKey: ['admin-fees'],
    queryFn: async () => (await apiRequest('/admin/fees', { token })).data,
    enabled: tab === 'fees',
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(feeSchema),
    values: feesQuery.data
      ? {
          percent_fee: Number(feesQuery.data.percent_fee),
          fixed_fee_aoa: Number(feesQuery.data.fixed_fee_aoa),
          min_fee_aoa: Number(feesQuery.data.min_fee_aoa || 0),
          notes: feesQuery.data.notes || '',
        }
      : undefined,
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, body }) =>
      apiRequest(`/admin/users/${id}`, { method: 'PATCH', body, token }),
    onSuccess: () => {
      setMessage('Utilizador actualizado.');
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => {
      setError(err.message);
      setMessage('');
    },
  });

  const updateFeeMutation = useMutation({
    mutationFn: (body) => apiRequest('/admin/fees', { method: 'PUT', body, token }),
    onSuccess: () => {
      setMessage('Comissão da plataforma actualizada.');
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin-fees'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => {
      setError(err.message);
      setMessage('');
    },
  });

  const overview = overviewQuery.data;
  const users = usersQuery.data || [];
  const isSuperadmin = currentUser?.role === 'superadmin';

  const tabs = [
    { id: 'overview', label: 'Visão geral', icon: Settings2 },
    { id: 'users', label: 'Utilizadores', icon: Users },
    { id: 'fees', label: 'Comissões', icon: Percent },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {isSuperadmin ? 'Superadministração' : 'Administração da plataforma'}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-navy/60 dark:text-white/60">
          Gestão global de utilizadores, acesso e comissões cobradas pela plataforma KwanzaPay
          em cada pagamento.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setMessage('');
              setError('');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm transition ${
              tab === id
                ? 'bg-brand text-white'
                : 'border border-navy/10 bg-white hover:bg-surface dark:border-white/10 dark:bg-[#121a2f]'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {message ? (
        <div className="rounded-lg border border-success/30 bg-success/5 px-4 py-3 text-sm text-success">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {tab === 'overview' ? (
        <div className="space-y-6">
          <ValueIntro
            title="Controlo total do GPO"
            subtitle="O superadmin gere contas, papéis e a comissão padrão que a plataforma retém por cada pagamento processado."
            points={[
              {
                title: 'Utilizadores',
                text: 'Consulte contas registadas, suspenda acessos e atribua papéis (desenvolvedor, comerciante, admin ou superadmin).',
              },
              {
                title: 'Comissões',
                text: 'Configure percentagem e valor fixo em AOA aplicados aos pagamentos via KwanzaPay.',
              },
              {
                title: 'Acesso global',
                text: 'O superadmin pode navegar em todas as áreas: administração, desenvolvedores, comerciante e checkout.',
              },
            ]}
          />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Utilizadores" value={String(overview?.users_total ?? '—')} />
            <StatCard label="Comerciantes" value={String(overview?.merchants_total ?? '—')} />
            <StatCard label="Aplicações" value={String(overview?.applications_total ?? '—')} />
            <StatCard
              label="Comissão actual"
              value={
                overview?.fee_config
                  ? `${Number(overview.fee_config.percent_fee).toFixed(2)}% + ${Number(
                      overview.fee_config.fixed_fee_aoa,
                    ).toFixed(2)} AOA`
                  : '—'
              }
              hint="Por pagamento"
            />
          </div>

          <div className="rounded-xl border border-navy/10 bg-white p-5 text-sm dark:border-white/10 dark:bg-[#121a2f]">
            <p className="font-medium">Conta superadmin (seed)</p>
            <p className="mt-2 text-navy/65 dark:text-white/65">
              Conta inicial: <strong>ildocuema@gmail.com</strong>. No login público só aparecem
              Desenvolvedor e Comerciante — ao autenticar-se, o sistema detecta o papel superadmin e
              redirecciona para esta área.
            </p>
            <Link to="/developers" className="mt-3 inline-block text-brand hover:underline">
              Ir ao portal de desenvolvedores
            </Link>
          </div>
        </div>
      ) : null}

      {tab === 'users' ? (
        <div className="space-y-4">
          {usersQuery.isLoading ? (
            <div className="h-32 animate-pulse rounded-xl bg-white dark:bg-[#121a2f]" />
          ) : users.length === 0 ? (
            <div className="rounded-xl border border-dashed border-navy/15 p-8 text-center text-sm">
              Ainda não há utilizadores para mostrar.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-navy/10 bg-white dark:border-white/10 dark:bg-[#121a2f]">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-navy/10 text-navy/50 dark:border-white/10 dark:text-white/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Utilizador</th>
                    <th className="px-4 py-3 font-medium">Papel</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3 font-medium">Acções</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-navy/5 dark:border-white/5">
                      <td className="px-4 py-3">
                        <p className="font-medium">{user.full_name || 'Sem nome'}</p>
                        <p className="text-xs text-navy/50 dark:text-white/50">{user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className="rounded-lg border border-navy/15 bg-surface px-2 py-1.5 dark:border-white/15 dark:bg-navy/40"
                          value={user.primary_role}
                          disabled={!isSuperadmin && user.primary_role === 'superadmin'}
                          onChange={(event) => {
                            updateUserMutation.mutate({
                              id: user.id,
                              body: { role: event.target.value },
                            });
                          }}
                        >
                          {Object.entries(ROLE_LABELS).map(([value, label]) => (
                            <option
                              key={value}
                              value={value}
                              disabled={value === 'superadmin' && !isSuperadmin}
                            >
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            user.is_active ? 'text-success' : 'text-danger'
                          }
                        >
                          {user.is_active ? 'Activo' : 'Suspenso'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          className="rounded-lg border border-navy/10 px-3 py-1.5 text-xs dark:border-white/10"
                          onClick={() =>
                            updateUserMutation.mutate({
                              id: user.id,
                              body: { is_active: !user.is_active },
                            })
                          }
                        >
                          {user.is_active ? 'Suspender' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {tab === 'fees' ? (
        <div className="max-w-xl space-y-4 rounded-xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f]">
          <div>
            <h2 className="font-display text-lg font-semibold">Comissão por pagamento</h2>
            <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
              Valor que a plataforma KwanzaPay pode cobrar em cada pagamento processado.
              Exemplo: 2,50% + 50 AOA.
            </p>
          </div>

          {feesQuery.isLoading ? (
            <div className="h-40 animate-pulse rounded-xl bg-surface dark:bg-navy/40" />
          ) : (
            <form
              className="space-y-4"
              onSubmit={handleSubmit((values) => updateFeeMutation.mutate(values))}
            >
              <label className="block space-y-1.5 text-sm">
                <span className="font-medium">Percentagem (%)</span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full rounded-lg border border-navy/15 bg-surface px-3 py-2.5 dark:border-white/15 dark:bg-navy/40"
                  {...register('percent_fee')}
                />
                {errors.percent_fee ? (
                  <span className="text-danger">{errors.percent_fee.message}</span>
                ) : null}
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-medium">Taxa fixa (AOA)</span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full rounded-lg border border-navy/15 bg-surface px-3 py-2.5 dark:border-white/15 dark:bg-navy/40"
                  {...register('fixed_fee_aoa')}
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-medium">Comissão mínima (AOA)</span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full rounded-lg border border-navy/15 bg-surface px-3 py-2.5 dark:border-white/15 dark:bg-navy/40"
                  {...register('min_fee_aoa')}
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-medium">Notas</span>
                <textarea
                  rows={3}
                  className="w-full rounded-lg border border-navy/15 bg-surface px-3 py-2.5 dark:border-white/15 dark:bg-navy/40"
                  {...register('notes')}
                />
              </label>

              <button
                type="submit"
                disabled={isSubmitting || updateFeeMutation.isPending}
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {updateFeeMutation.isPending ? 'A guardar…' : 'Guardar comissão'}
              </button>

              <button
                type="button"
                className="ml-2 text-sm text-navy/50 hover:underline dark:text-white/50"
                onClick={() => reset()}
              >
                Repor
              </button>
            </form>
          )}
        </div>
      ) : null}
    </div>
  );
}
