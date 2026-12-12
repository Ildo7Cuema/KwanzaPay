import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  KeyRound,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Download,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import StatCard from '../../components/StatCard';
import ValueIntro from '../../components/ValueIntro';
import Modal from '../../components/Modal';

const schema = z.object({
  name: z.string().min(2, 'Nome obrigatório'),
  description: z.string().max(500).optional(),
  websiteUrl: z.string().url('URL inválida').optional().or(z.literal('')),
  returnUrl: z.string().url('URL inválida').optional().or(z.literal('')),
});

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.left = '-9999px';
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  document.body.removeChild(area);
}

function buildCredentialsFile(credentials) {
  const appName = credentials.applicationName || 'aplicacao';
  const environment = credentials.environment || 'sandbox';
  const lines = [
    `# KwanzaPay — credenciais ${environment}`,
    `# Aplicação: ${appName}`,
    credentials.applicationId ? `# Application ID: ${credentials.applicationId}` : null,
    `# Gerado em: ${new Date().toISOString()}`,
    `# A chave secreta é mostrada apenas uma vez. Não partilhe este ficheiro.`,
    '',
    `KWANZAPAY_PUBLIC_KEY=${credentials.public_key}`,
    `KWANZAPAY_SECRET_KEY=${credentials.secret_key}`,
    `KWANZAPAY_ENVIRONMENT=${environment}`,
  ].filter((line) => line !== null);

  return lines.join('\n') + '\n';
}

function slugify(value) {
  return String(value || 'aplicacao')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'aplicacao';
}

function downloadCredentialsFile(credentials) {
  const content = buildCredentialsFile(credentials);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `kwanzapay-${slugify(credentials.applicationName)}-${credentials.environment || 'sandbox'}-${stamp}.env`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function CredentialRow({ label, value, copied, onCopy }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-[11px] uppercase tracking-wide text-navy/50 dark:text-white/50">
          {label}
        </p>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-navy/10 bg-white px-2 py-1 text-[11px] font-medium text-navy/80 hover:bg-surface dark:border-white/15 dark:bg-navy/40 dark:text-white/80 dark:hover:bg-white/10"
        >
          {copied ? <Check size={12} className="text-success" /> : <Copy size={12} />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <p className="rounded-lg bg-white/80 px-3 py-2 dark:bg-navy/50">{value}</p>
    </div>
  );
}

export default function ApplicationsPage() {
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [createdSecrets, setCreatedSecrets] = useState(null);
  const [copiedField, setCopiedField] = useState('');
  const [error, setError] = useState('');

  const { data, isLoading, isError, error: queryError } = useQuery({
    queryKey: ['applications'],
    queryFn: async () => {
      const result = await apiRequest('/applications', { token });
      return result.data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', websiteUrl: '', returnUrl: '' },
  });

  function closeFormModal() {
    setShowForm(false);
    reset();
  }

  async function handleCopy(field, value) {
    try {
      await copyText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? '' : current));
      }, 2000);
    } catch {
      setError('Não foi possível copiar para a área de transferência.');
    }
  }

  const createMutation = useMutation({
    mutationFn: (body) => apiRequest('/applications', { method: 'POST', body, token }),
    onSuccess: (result) => {
      setCopiedField('');
      setCreatedSecrets({
        ...result.data.credentials.sandbox,
        applicationId: result.data.application?.id,
        applicationName: result.data.application?.name,
        environment: 'sandbox',
      });
      closeFormModal();
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => setError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiRequest(`/applications/${id}`, { method: 'DELETE', token }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['applications'] }),
    onError: (err) => setError(err.message),
  });

  const rotateMutation = useMutation({
    mutationFn: ({ id }) =>
      apiRequest(`/applications/${id}/api-keys/rotate`, {
        method: 'POST',
        body: { environment: 'sandbox' },
        token,
      }),
    onSuccess: (result, variables) => {
      setCopiedField('');
      setCreatedSecrets({
        ...result.data.credentials,
        applicationId: variables.id,
        applicationName: variables.name,
        environment: 'sandbox',
      });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => setError(err.message),
  });

  const apps = data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            Portal do desenvolvedor
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-navy/60 dark:text-white/60">
            Integre o KwanzaPay como gateway de pagamentos online (GPO) nas suas aplicações
            através de uma API única.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
        >
          <Plus size={16} />
          Nova aplicação
        </button>
      </div>

      <ValueIntro
        title="Como o KwanzaPay serve a sua integração"
        subtitle="Em vez de ligar a sua aplicação directamente a vários provedores financeiros, usa o KwanzaPay como camada única de orquestração de pagamentos para o mercado angolano."
        points={[
          {
            title: '1. Registe a aplicação',
            text: 'Crie um projecto com nome, domínio e URL de retorno. Cada aplicação recebe credenciais próprias.',
          },
          {
            title: '2. Obtenha as chaves de API',
            text: 'Use chaves de teste para o sandbox e chaves de produção quando estiver pronto a cobrar em AOA.',
          },
          {
            title: '3. Aceite pagamentos',
            text: 'Chame a API REST, redireccione para o checkout hospedado e receba confirmações por webhooks.',
          },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Aplicações" value={String(apps.length)} />
        <StatCard label="Pagamentos" value="0" />
        <StatCard label="Volume" value="0 AOA" />
        <StatCard label="Taxa de aprovação" value="—" />
      </div>

      {error || isError ? (
        <div className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error || queryError?.message}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-3">
          {[1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl bg-white dark:bg-[#121a2f]" />
          ))}
        </div>
      ) : apps.length === 0 ? (
        <div className="rounded-xl border border-dashed border-navy/15 bg-white p-8 text-center dark:border-white/15 dark:bg-[#121a2f]">
          <p className="font-medium">Ainda não tem aplicações</p>
          <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
            Crie a primeira aplicação para obter credenciais do ambiente de testes e começar a
            integrar o gateway.
          </p>
          <button
            type="button"
            onClick={() => {
              setError('');
              setShowForm(true);
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand/90"
          >
            <Plus size={16} />
            Nova aplicação
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {apps.map((app) => (
            <div
              key={app.id}
              className="flex flex-col gap-4 rounded-xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f] md:flex-row md:items-center md:justify-between"
            >
              <div>
                <Link
                  to={`/developers/applications/${app.id}`}
                  className="font-display text-lg font-semibold hover:text-brand"
                >
                  {app.name}
                </Link>
                <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
                  {app.description || 'Sem descrição'} · {app.status}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/developers/applications/${app.id}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-navy/10 px-3 py-2 text-sm dark:border-white/10"
                >
                  <ExternalLink size={14} />
                  Detalhes
                </Link>
                <button
                  type="button"
                  onClick={() => rotateMutation.mutate({ id: app.id, name: app.name })}
                  className="inline-flex items-center gap-2 rounded-lg border border-navy/10 px-3 py-2 text-sm dark:border-white/10"
                >
                  <KeyRound size={14} />
                  Rodar chaves
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Eliminar esta aplicação?')) {
                      deleteMutation.mutate(app.id);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-lg border border-danger/20 px-3 py-2 text-sm text-danger"
                >
                  <Trash2 size={14} />
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={showForm}
        onClose={closeFormModal}
        title="Nova aplicação"
        description="Defina o projecto e gere automaticamente as chaves do ambiente de testes."
      >
        <form
          onSubmit={handleSubmit((values) => {
            setError('');
            createMutation.mutate(values);
          })}
          className="space-y-4"
        >
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Nome</span>
            <input
              autoFocus
              placeholder="Ex.: Loja Online Angola"
              className="w-full rounded-lg border border-navy/15 bg-surface px-3 py-2.5 outline-none ring-brand focus:ring-2 dark:border-white/15 dark:bg-navy/40"
              {...register('name')}
            />
            {errors.name ? <span className="text-danger">{errors.name.message}</span> : null}
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Descrição</span>
            <textarea
              rows={3}
              placeholder="Breve descrição da aplicação"
              className="w-full rounded-lg border border-navy/15 bg-surface px-3 py-2.5 outline-none ring-brand focus:ring-2 dark:border-white/15 dark:bg-navy/40"
              {...register('description')}
            />
          </label>

          <div className="space-y-4 rounded-xl border border-navy/10 bg-surface/60 p-4 dark:border-white/10 dark:bg-navy/30">
            <p className="text-xs font-medium uppercase tracking-wide text-navy/50 dark:text-white/50">
              Endereços da aplicação
            </p>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">Website</span>
              <p className="text-xs leading-relaxed text-navy/60 dark:text-white/60">
                Endereço público do seu site, loja ou aplicação. Serve para identificar o
                projecto no painel KwanzaPay. Campo opcional.
              </p>
              <input
                placeholder="Ex.: https://minhaloja.co.ao"
                className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 outline-none ring-brand focus:ring-2 dark:border-white/15 dark:bg-navy/40"
                {...register('websiteUrl')}
              />
              <p className="text-[11px] text-navy/45 dark:text-white/45">
                Outros exemplos: https://app.minhaempresa.ao · https://www.meusite.com
              </p>
              {errors.websiteUrl ? (
                <span className="text-danger">{errors.websiteUrl.message}</span>
              ) : null}
            </label>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">URL de retorno</span>
              <p className="text-xs leading-relaxed text-navy/60 dark:text-white/60">
                Página para onde o cliente é redireccionado depois de concluir (ou cancelar) o
                pagamento no checkout KwanzaPay. Deve ser uma página sua, por exemplo de
                “obrigado” ou “estado do pedido”. Campo opcional nesta fase.
              </p>
              <input
                placeholder="Ex.: https://minhaloja.co.ao/pagamento/resultado"
                className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 outline-none ring-brand focus:ring-2 dark:border-white/15 dark:bg-navy/40"
                {...register('returnUrl')}
              />
              <p className="text-[11px] text-navy/45 dark:text-white/45">
                Outros exemplos: https://app.minhaempresa.ao/checkout/callback ·
                https://www.meusite.com/obrigado
              </p>
              {errors.returnUrl ? (
                <span className="text-danger">{errors.returnUrl.message}</span>
              ) : null}
            </label>
          </div>

          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <div className="flex flex-col-reverse gap-2 border-t border-navy/10 pt-4 dark:border-white/10 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeFormModal}
              className="rounded-lg px-4 py-2.5 text-sm hover:bg-surface dark:hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || createMutation.isPending}
              className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {createMutation.isPending ? 'A criar…' : 'Criar e gerar chaves'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(createdSecrets)}
        onClose={() => {
          setCreatedSecrets(null);
          setCopiedField('');
        }}
        title="Guarde estas credenciais"
        description="A chave secreta é mostrada apenas uma vez. Copie ou exporte o ficheiro para o seu dispositivo."
        size="md"
      >
        {createdSecrets ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-4">
              <p className="text-sm font-medium">Ambiente de testes</p>
              {createdSecrets.applicationName ? (
                <p className="mt-1 text-xs text-navy/60 dark:text-white/60">
                  Aplicação: {createdSecrets.applicationName}
                </p>
              ) : null}
              <div className="mt-3 space-y-3 font-mono text-xs break-all">
                <CredentialRow
                  label="Chave pública"
                  value={createdSecrets.public_key}
                  copied={copiedField === 'public'}
                  onCopy={() => handleCopy('public', createdSecrets.public_key)}
                />
                <CredentialRow
                  label="Chave secreta"
                  value={createdSecrets.secret_key}
                  copied={copiedField === 'secret'}
                  onCopy={() => handleCopy('secret', createdSecrets.secret_key)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'all',
                      [
                        `KWANZAPAY_PUBLIC_KEY=${createdSecrets.public_key}`,
                        `KWANZAPAY_SECRET_KEY=${createdSecrets.secret_key}`,
                      ].join('\n')
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy/10 px-3 py-2.5 text-sm hover:bg-surface dark:border-white/10 dark:hover:bg-white/10"
                >
                  {copiedField === 'all' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedField === 'all' ? 'Tudo copiado' : 'Copiar ambas'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadCredentialsFile(createdSecrets)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy/10 px-3 py-2.5 text-sm hover:bg-surface dark:border-white/10 dark:hover:bg-white/10"
                >
                  <Download size={14} />
                  Exportar ficheiro .env
                </button>
              </div>
              <button
                type="button"
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white"
                onClick={() => {
                  setCreatedSecrets(null);
                  setCopiedField('');
                }}
              >
                Já guardei
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
