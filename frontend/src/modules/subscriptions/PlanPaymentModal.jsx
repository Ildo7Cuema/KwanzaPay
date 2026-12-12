import { useState } from 'react';
import { Loader2, FileText } from 'lucide-react';
import Modal from '../../components/Modal';
import mcxExpressIcon from '../../assets/brands/multicaixa-express.png';
import mcxIcon from '../../assets/brands/multicaixa.png';

function formatAoa(value) {
  return `${Number(value || 0).toLocaleString('pt-AO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} AOA`;
}

const METHODS = [
  {
    id: 'multicaixa_express',
    label: 'Multicaixa Express',
    hint: 'Pague com o telefone via app Multicaixa Express',
    logo: mcxExpressIcon,
    logoAlt: 'Ícone oficial Multicaixa Express',
  },
  {
    id: 'referencia',
    label: 'Referência Multicaixa',
    hint: 'Gere uma referência e pague num ATM / agente',
    logo: mcxIcon,
    logoAlt: 'Logótipo Multicaixa',
  },
];

export default function PlanPaymentModal({
  open,
  plan,
  loading,
  error,
  onClose,
  onConfirm,
}) {
  const [method, setMethod] = useState('multicaixa_express');
  const [phone, setPhone] = useState('');

  if (!plan) return null;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!loading) onClose?.();
      }}
      title="Pagamento do plano"
      description={`${plan.name} · ${formatAoa(plan.price_aoa)}`}
      size="md"
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-navy/10 bg-surface/80 px-4 py-3 dark:border-white/10 dark:bg-navy/40">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-navy/60 dark:text-white/60">Total a pagar</span>
            <span className="font-display text-xl font-semibold text-brand">
              {formatAoa(plan.price_aoa)}
            </span>
          </div>
          <p className="mt-2 text-xs text-navy/50 dark:text-white/50">
            Comissão do plano: {plan.percent_fee}% + {formatAoa(plan.fixed_fee_aoa)}
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Método de pagamento</p>
          <div className="grid gap-2">
            {METHODS.map((item) => {
              const active = method === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={loading}
                  onClick={() => setMethod(item.id)}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${
                    active
                      ? 'border-[#FF7E12] bg-[#FF7E12]/[0.08] ring-1 ring-[#FF7E12]/50'
                      : 'border-navy/10 hover:border-[#FF7E12]/40 dark:border-white/10'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-navy/10 dark:ring-white/10">
                    <img
                      src={item.logo}
                      alt={item.logoAlt}
                      width={44}
                      height={44}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold tracking-tight">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-navy/55 dark:text-white/55">
                      {item.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {method === 'multicaixa_express' ? (
          <label className="block text-sm">
            <span className="font-medium">Telefone (opcional)</span>
            <input
              type="tel"
              value={phone}
              disabled={loading}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9XX XXX XXX"
              className="mt-1.5 w-full rounded-xl border border-navy/15 bg-white px-3 py-2.5 outline-none ring-brand focus:ring-2 dark:border-white/15 dark:bg-navy/40"
            />
          </label>
        ) : (
          <div className="rounded-xl border border-dashed border-navy/20 px-3 py-3 text-xs text-navy/60 dark:border-white/20 dark:text-white/60">
            Após confirmar, a referência será gerada e a fatura ficará no seu perfil.
          </div>
        )}

        {error ? (
          <div className="rounded-lg border border-danger/25 bg-danger/5 px-3 py-2 text-sm text-danger">
            {error}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-navy/70 hover:bg-surface dark:text-white/70 dark:hover:bg-white/10"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onConfirm({ paymentMethod: method, phone })}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90 disabled:opacity-60"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
            {loading ? 'A processar…' : 'Pagar e emitir fatura'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
