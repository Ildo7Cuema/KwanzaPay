import { useState } from 'react';
import { BookOpen, Code2, Terminal, Webhook } from 'lucide-react';

const TABS = [
  { id: 'quickstart', label: 'Início rápido', icon: BookOpen },
  { id: 'payments', label: 'Pagamentos', icon: Code2 },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'sdk', label: 'SDK', icon: Terminal },
];

const CURL = `curl -X POST http://localhost:4000/api/v1/payments \\
  -H "Authorization: Bearer sk_test_…" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: demo-1" \\
  -d '{
    "amount": 1500,
    "currency": "AOA",
    "description": "Encomenda demo",
    "reference": "ORD-1"
  }'`;

const SDK = `import { KwanzaPay } from '@kwanzapay/sdk';

const kp = new KwanzaPay({ secretKey: process.env.KP_SECRET });

const payment = await kp.createPayment({
  amount: 2500,
  currency: 'AOA',
  description: 'Encomenda #42',
  idempotencyKey: 'ord-42',
});

// Redireccionar o cliente:
window.location = payment.checkout_url;`;

function CodeBlock({ children }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-navy p-4 text-xs leading-relaxed text-white/90">
      <code>{children}</code>
    </pre>
  );
}

export default function DocsPage() {
  const [tab, setTab] = useState('quickstart');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Documentação da API</h1>
        <p className="mt-1 max-w-2xl text-sm text-navy/60 dark:text-white/60">
          Integre pagamentos em AOA com chaves sandbox e o checkout hospedado KwanzaPay.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
              tab === id
                ? 'bg-brand text-white'
                : 'border border-navy/10 bg-white text-navy/70 hover:bg-surface dark:border-white/10 dark:bg-[#121a2f] dark:text-white/70'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-navy/10 bg-white p-5 dark:border-white/10 dark:bg-[#121a2f]">
        {tab === 'quickstart' ? (
          <div className="space-y-4 text-sm">
            <h2 className="font-display text-lg font-semibold">Início rápido</h2>
            <ol className="list-decimal space-y-2 pl-5 text-navy/80 dark:text-white/80">
              <li>Crie uma aplicação em Desenvolvedores e guarde a <code className="text-brand">sk_test_</code>.</li>
              <li>Crie um pagamento via API ou SDK.</li>
              <li>Redireccione o cliente para <code className="text-brand">checkout_url</code>.</li>
              <li>No sandbox, escolha simular aprovação / rejeição / pendente.</li>
              <li>Confirme o estado com <code>GET /payments/:id</code> ou webhooks.</li>
            </ol>
            <p className="text-navy/60 dark:text-white/60">
              Spec OpenAPI: <code>/api/v1/openapi.json</code> · ficheiros em <code>docs/</code> no repositório.
            </p>
            <CodeBlock>{CURL}</CodeBlock>
          </div>
        ) : null}

        {tab === 'payments' ? (
          <div className="space-y-4 text-sm">
            <h2 className="font-display text-lg font-semibold">Pagamentos</h2>
            <ul className="space-y-2 text-navy/80 dark:text-white/80">
              <li>
                <code className="text-brand">POST /payments</code> — criar (API Key + Idempotency-Key)
              </li>
              <li>
                <code className="text-brand">GET /payments/:id</code> — consultar (público limitado)
              </li>
              <li>
                <code className="text-brand">POST /payments/:id/confirm</code> — confirmar no sandbox
              </li>
              <li>
                <code className="text-brand">POST /payments/:id/cancel</code> — cancelar
              </li>
              <li>
                <code className="text-brand">GET /payments/methods</code> — métodos disponíveis
              </li>
            </ul>
            <p>
              Estados: <code>created</code> → <code>processing</code> →{' '}
              <code>succeeded</code> | <code>failed</code> | <code>pending</code>
            </p>
            <CodeBlock>{CURL}</CodeBlock>
          </div>
        ) : null}

        {tab === 'webhooks' ? (
          <div className="space-y-4 text-sm">
            <h2 className="font-display text-lg font-semibold">Webhooks</h2>
            <p className="text-navy/80 dark:text-white/80">
              Quando um endpoint activo existir para a aplicação, a KwanzaPay entrega eventos
              assinados por HMAC-SHA256.
            </p>
            <ul className="space-y-1 text-navy/80 dark:text-white/80">
              <li>
                Eventos: <code>payment.created</code>, <code>payment.pending</code>,{' '}
                <code>payment.succeeded</code>, <code>payment.failed</code>,{' '}
                <code>payment.cancelled</code>
              </li>
              <li>
                Headers: <code>X-KwanzaPay-Event</code>, <code>X-KwanzaPay-Timestamp</code>,{' '}
                <code>X-KwanzaPay-Signature</code>
              </li>
              <li>
                Assinatura: HMAC-SHA256 de <code>{'{timestamp}.{body}'}</code>
              </li>
            </ul>
            <CodeBlock>{`const crypto = require('crypto');
const expected = crypto
  .createHmac('sha256', secret)
  .update(timestamp + '.' + rawBody)
  .digest('hex');`}</CodeBlock>
          </div>
        ) : null}

        {tab === 'sdk' ? (
          <div className="space-y-4 text-sm">
            <h2 className="font-display text-lg font-semibold">SDK JavaScript</h2>
            <p className="text-navy/80 dark:text-white/80">
              Pacote local <code>@kwanzapay/sdk</code> em <code>sdk/</code> — Node 18+ com{' '}
              <code>fetch</code>.
            </p>
            <CodeBlock>{SDK}</CodeBlock>
            <p className="text-navy/60 dark:text-white/60">
              Métodos: <code>createPayment</code>, <code>getPayment</code>,{' '}
              <code>cancelPayment</code>, <code>listPaymentMethods</code>.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
