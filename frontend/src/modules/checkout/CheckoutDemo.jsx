import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FlaskConical,
  Loader2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import Button from '../../components/Button';

const AMOUNT = 1500;
const REFERENCE = 'KP-DEMO-001';
const MERCHANT = 'Comerciante demonstração';

const METHODS = [
  {
    id: 'sandbox',
    label: 'Ambiente de testes — simular pagamento',
    hint: 'Não movimenta dinheiro real',
    icon: FlaskConical,
  },
];

const OUTCOMES = [
  {
    id: 'succeeded',
    label: 'Pagamento aprovado',
    description: 'Simula confirmação imediata do provedor.',
    icon: CheckCircle2,
  },
  {
    id: 'pending',
    label: 'Pagamento pendente',
    description: 'Simula espera por confirmação (ex.: referência).',
    icon: Clock3,
  },
  {
    id: 'failed',
    label: 'Pagamento rejeitado',
    description: 'Simula falha ou recusa do provedor.',
    icon: XCircle,
  },
];

function formatAoa(value) {
  return `${value.toLocaleString('pt-AO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} AOA`;
}

function ResultView({ status, onRetry }) {
  const config = {
    succeeded: {
      icon: CheckCircle2,
      title: 'Pagamento aprovado',
      tone: 'text-success',
      panel: 'border-success/25 bg-success/5',
      message:
        'A demonstração confirmou o pagamento com sucesso. Num ambiente real, o comerciante receberia o webhook payment.succeeded.',
    },
    pending: {
      icon: Clock3,
      title: 'Pagamento pendente',
      tone: 'text-warning',
      panel: 'border-warning/30 bg-warning/10',
      message:
        'A operação ficou a aguardar confirmação. Num ambiente real, o estado seria actualizado quando o provedor notificar o KwanzaPay.',
    },
    failed: {
      icon: XCircle,
      title: 'Pagamento rejeitado',
      tone: 'text-danger',
      panel: 'border-danger/25 bg-danger/5',
      message:
        'A simulação recusou o pagamento. Pode tentar novamente ou escolher outro resultado de teste.',
    },
  }[status];

  const Icon = config.icon;

  return (
    <div className={`rounded-2xl border p-6 ${config.panel}`}>
      <Icon className={`${config.tone} mx-auto`} size={48} />
      <h2 className="mt-4 text-center font-display text-xl font-semibold">{config.title}</h2>
      <p className="mt-2 text-center text-sm leading-relaxed text-navy/65 dark:text-white/65">
        {config.message}
      </p>

      <dl className="mt-6 space-y-2 rounded-xl bg-white/70 px-4 py-3 text-sm dark:bg-navy/40">
        <div className="flex justify-between gap-3">
          <dt className="text-navy/50 dark:text-white/50">Referência</dt>
          <dd className="font-medium">{REFERENCE}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-navy/50 dark:text-white/50">Valor</dt>
          <dd className="font-medium">{formatAoa(AMOUNT)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-navy/50 dark:text-white/50">Estado</dt>
          <dd className="font-medium">
            {status === 'succeeded'
              ? 'Aprovado'
              : status === 'pending'
                ? 'Pendente'
                : 'Rejeitado'}
          </dd>
        </div>
      </dl>

      <Button
        variant="primary"
        icon={RotateCcw}
        className="mt-6 w-full rounded-lg"
        onClick={onRetry}
      >
        Novo pagamento de demonstração
      </Button>
    </div>
  );
}

export default function CheckoutDemo() {
  const [step, setStep] = useState('form');
  const [methodId, setMethodId] = useState('sandbox');
  const [outcomeId, setOutcomeId] = useState('succeeded');
  const [error, setError] = useState('');

  const selectedOutcome = useMemo(
    () => OUTCOMES.find((item) => item.id === outcomeId),
    [outcomeId],
  );

  async function handleContinue() {
    setError('');

    if (!methodId) {
      setError('Seleccione um método de pagamento.');
      return;
    }

    if (!outcomeId) {
      setError('Seleccione o resultado a simular.');
      return;
    }

    setStep('processing');

    await new Promise((resolve) => {
      window.setTimeout(resolve, 1400);
    });

    setStep(outcomeId);
  }

  function resetDemo() {
    setStep('form');
    setMethodId('sandbox');
    setOutcomeId('succeeded');
    setError('');
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="rounded-2xl border border-navy/10 bg-white p-6 dark:border-white/10 dark:bg-[#121a2f]">
        <BrandLogo size={40} className="text-lg text-navy dark:text-white" />
        <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-brand">
          Checkout hospedado
        </p>
        <h1 className="mt-3 font-display text-xl font-semibold">Pagamento de demonstração</h1>
        <p className="mt-2 text-sm leading-relaxed text-navy/65 dark:text-white/65">
          Esta é a página de pagamento hospedada pelo gateway. Os seus clientes vêem o valor em
          AOA, a referência e os métodos disponíveis — sem a sua aplicação recolher dados
          sensíveis de cartão.
        </p>

        {step === 'form' ? (
          <>
            <div className="mt-6 rounded-xl bg-surface px-4 py-5 dark:bg-navy/40">
              <p className="text-sm text-navy/60 dark:text-white/60">Valor a pagar</p>
              <p className="font-display text-3xl font-semibold tracking-tight">
                {formatAoa(AMOUNT)}
              </p>
              <p className="mt-2 text-xs text-navy/50 dark:text-white/50">
                {MERCHANT} · Referência {REFERENCE}
              </p>
            </div>

            <div className="mt-6 space-y-2">
              <p className="text-sm font-medium">Método de pagamento</p>
              {METHODS.map((method) => {
                const selected = methodId === method.id;
                const Icon = method.icon;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setMethodId(method.id)}
                    className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${
                      selected
                        ? 'border-brand bg-brand/5 ring-2 ring-brand/30'
                        : 'border-navy/10 hover:border-brand/40 dark:border-white/10'
                    }`}
                  >
                    <Icon size={18} className="mt-0.5 shrink-0 text-brand" strokeWidth={1.75} />
                    <span className="min-w-0">
                      <span className="block font-medium">{method.label}</span>
                      <span className="mt-1 block text-xs text-navy/55 dark:text-white/55">
                        {method.hint}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-2">
              <p className="text-sm font-medium">Resultado a simular</p>
              <div className="space-y-2">
                {OUTCOMES.map((outcome) => {
                  const selected = outcomeId === outcome.id;
                  const Icon = outcome.icon;
                  return (
                    <button
                      key={outcome.id}
                      type="button"
                      onClick={() => setOutcomeId(outcome.id)}
                      className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${
                        selected
                          ? 'border-brand bg-brand/5'
                          : 'border-navy/10 hover:border-brand/40 dark:border-white/10'
                      }`}
                    >
                      <Icon size={18} className="mt-0.5 shrink-0 text-brand" strokeWidth={1.75} />
                      <span className="min-w-0">
                        <span className="block font-medium">{outcome.label}</span>
                        <span className="mt-1 block text-xs text-navy/55 dark:text-white/55">
                          {outcome.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}

            <Button
              variant="primary"
              icon={ArrowRight}
              className="mt-6 w-full rounded-lg"
              onClick={handleContinue}
            >
              Continuar
            </Button>

            <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-navy/50 dark:text-white/50">
              <ShieldCheck size={14} />
              Simulação segura · {selectedOutcome?.label}
            </p>
          </>
        ) : null}

        {step === 'processing' ? (
          <div className="mt-8 flex flex-col items-center py-10 text-center">
            <Loader2 className="animate-spin text-brand" size={40} />
            <p className="mt-4 font-display text-lg font-semibold">A processar pagamento…</p>
            <p className="mt-2 text-sm text-navy/60 dark:text-white/60">
              A contactar o adaptador sandbox do KwanzaPay.
            </p>
          </div>
        ) : null}

        {step === 'succeeded' || step === 'pending' || step === 'failed' ? (
          <div className="mt-6">
            <ResultView status={step} onRetry={resetDemo} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
