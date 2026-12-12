# KwanzaPay — Integrações

## Contrato do adaptador

Todos os provedores implementam:

```js
createPayment(payload)
getPaymentStatus(externalId)
cancelPayment(externalId)
refundPayment(externalId, amount)
verifyWebhook(headers, body)
getAvailableMethods()
```

Localização: `backend/src/modules/providers/`

## Adaptadores

| Adapter | Estado | Notas |
|---------|--------|-------|
| `SandboxAdapter` | Operacional | Simula sucesso, falha, pendente, expirado |
| `EmisAdapter` | Estrutural | **Parceiro alvo:** GPO EMIS via **Banco BAI** — ver [parceiro-bai-gpo.md](./parceiro-bai-gpo.md) |
| `AppyPayAdapter` | Estrutural | Alternativa / reserva; não é o caminho principal actual |

**Parceiro de liquidação escolhido:** Banco BAI (GPO / Multicaixa Express, canal EMIS).

**Regra:** nunca inventar endpoints, credenciais ou respostas de APIs financeiras reais. Implementar o `EmisAdapter` só após receber documentação e sandbox oficiais do BAI/EMIS.

## Checkout hospedado

URL alvo (local): `http://localhost:5173/pay/{payment_id}`  
URL alvo (produção): `checkout.kwanzapay.ao/pay/{payment_id}`

Não recolhe nem armazena dados completos de cartão.

## SDK e exemplos

- SDK JS: `sdk/` (`@kwanzapay/sdk`)
- Exemplos: `docs/examples/`
- OpenAPI: `docs/openapi.yaml` · `GET /api/v1/openapi.yaml`

## Conformidade

- Sem custódia/liquidação de fundos sem enquadramento jurídico BNA
- PCI DSS: dados sensíveis de cartão fora da infraestrutura sempre que possível

## Validação de parceiros (pré-produção)

Antes de activar `sk_live_`:

1. Concluir adesão GPO no **BAI** e obter docs/credenciais (ver [parceiro-bai-gpo.md](./parceiro-bai-gpo.md)).
2. Implementar o `EmisAdapter` real (substituir stub) e testes de sandbox BAI/EMIS.
3. Validar webhooks/callbacks inbound do GPO + assinatura.
4. Correr o [checklist go-live](./go-live-checklist.md) e [operações](./operations.md).
5. Manter Sandbox KwanzaPay disponível para desenvolvedores mesmo após go-live.
