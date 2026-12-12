# Comparação de preços — GPO / Gateways (Angola e referência África)

**Objectivo:** perceber se o mercado usa **assinatura mensal** ou só **comissão por pagamento**, e posicionar o KwanzaPay sem perder clientes.

**Data da pesquisa:** 2026-03-08  
**Fontes públicas:** sites/FTI dos players (valores podem mudar — confirmar comercialmente).

---

## 1. Conclusão rápida

| Tipo de player | Modelo dominante |
|----------------|------------------|
| **Bancos (GPO EMIS directo)** | Quase só **comissão por transacção** (ex. 0,30%). Sem “SaaS” de plataforma. |
| **AppyPay (PSP Angola)** | **Sem adesão nem mensalidade** — só comissão (~0,40% min 50 / máx 1 500 AOA) + taxa do banco. |
| **FaciConnect (Angola)** | **Assinatura + comissão** (ex. 15 000 Kz/mês + 0,9%). |
| **Paystack / Flutterwave / Stripe Payments** | **Sem mensalidade** no core — só % por pagamento bem-sucedido. |
| **KwanzaPay (adoptado)** | **Freemium:** Starter **0**/mês + 2,5%+50; planos pagos 15 000+/mês com % **1,5% → 0,7%**. |

**Decisão:** adoptada a **Opção A (freemium)** para não perder PME/developers face à AppyPay, mantendo upgrade estilo FaciConnect com comissão mais baixa.

---

## 2. Quadro comparativo

| Player | Mensalidade / adesão | Comissão por pagamento | Notas |
|--------|----------------------|------------------------|-------|
| **GPO banco (ex. Standard Bank FTI 2025)** | Não publicada como SaaS | **0,30%** MCX | Cliente do banco; liquidação no banco |
| **BFA (TPA físico/virtual — preçário formulário)** | Instalação ~6 000 + **mensalidade ~10 000** TPA | Multicaixa ~**1%** (máx ~2 000) | Mais TPA do que “API SaaS” |
| **AppyPay** | **0** adesão / **0** mensalidade | **0,40%** (mín. 50, máx. 1 500 AOA) | Comerciante ainda precisa GPO/REF no **banco de apoio**; AppyPay não custodia fundos |
| **FaciConnect** | **Básico 15 000 Kz/mês** | **+ 0,9%** | Essencial/Corporativo: mensalidade ↑, % ↓ (0,8% / 0,7%); há caução |
| **ProxyPay** | Conta comerciante gratuita (pricing sob consulta) | Não público no site | API OPG para Multicaixa Express |
| **Paystack** | **0** setup / **0** mensalidade | Ex. NG: **1,5% + fixo** (caps) | “Só ganhamos quando você ganha” |
| **Flutterwave** | **0** mensalidade típica | Ex. NG local ~**2%** | Idem take-rate |
| **Stripe Payments** | **0** mensalidade no pagamento | Ex. US ~2,9% + $0,30 | Billing (produto à parte) pode ter % extra ou plano |
| **KwanzaPay (freemium)** | **0** (Starter) / **15k–180k** (pagos) | **2,5%+50 → 0,7%+20** conforme plano | Entrada grátis; upgrade baixa a % |

---

## 3. O que isto significa para o KwanzaPay

### Onde a assinatura faz sentido
- Plataforma **SaaS** (API unificada, painéis, webhooks, multi-banco, suporte) — como FaciConnect.
- Planos **opcionais** para quem quer SLA, volume alto, white-label, equipa dedicada.
- Produtos **não-pagamento** (ex. AppyPay SWEG: software de associações com subscrição ~17 000 Kz/mês) — assinatura é normal em software, não no “só gateway”.

### Onde a assinatura obrigatória perde clientes
- Concorrente directo AppyPay: **entrar sem mensalidade**.
- Bancos: comerciante já paga % ao banco; acrescentar 15 000 + 2,5%+50 é “dupla carga” pesada.
- Developers a testar / startups com volume baixo: 15 000/mês sem vendas = abandono.

### Comparação numérica (exemplo)

Hipótese: comerciante processa **2 000 000 AOA**/mês em pagamentos.

| | AppyPay (~0,40%)* | FaciConnect Básico | KwanzaPay Starter | KwanzaPay Business Sem. |
|--|-------------------|--------------------|--------------------|-------------------------|
| Mensalidade | 0 | 15 000 | **0** | 15 000 equiv. |
| Comissão | ~8 000 (c/ teto) | 18 000 (0,9%) | ~50 000 + 50×N | ~18 000 (0,9%) + 25×N |
| **Posição** | entrada barata | assinatura+% baixa | **compete na entrada** | **compete no volume** |

\*AppyPay: 0,40% com máx. 1 500/tx — em muitas txs pequenas o teto conta; mesmo assim **sem mensalidade**. Mais a comissão do banco de apoio.

---

## 4. Recomendação de posicionamento (para não perder assinantes)

### Opção A — Freemium + comissão (mais alinhada ao mercado Paystack/AppyPay) — **recomendada para crescimento**

| Plano | Mensalidade | Comissão sugerida |
|-------|-------------|-------------------|
| **Starter (grátis)** | 0 | 2,5% + 50 AOA (ou alinhar a 1,5–2%) |
| **Profissional** | 15 000 | 1,5% + 35 AOA |
| **Business** | 45 000 (trimestral opcional) | 1,0% + 25 AOA |
| **Enterprise** | Negociado | Negociado |

- Entrada **sem fricção** (como AppyPay/Paystack).
- Quem quer suporte/volume/marca baixa a % com assinatura (como FaciConnect, mas com free tier).
- Continua a haver receita de **comissão** (exigência das políticas do banco/spread).

### Opção B — Manter assinatura obrigatória (só se o valor for claro)

Só sustenta 15 000/mês se o KwanzaPay entregar o que AppyPay **não** dá de forma simples, por exemplo:
- parceiro **não** precisa pedir GPO no banco (Modelo C),
- multi-banco / payout no IBAN,
- onboarding em minutos,
- suporte e reconciliação superiores.

Nesse caso, **baixar a comissão** para ~0,7–1,0% (faixa FaciConnect) e não 2,5%+50 — senão fica o pior dos dois mundos (mensalidade alta **e** take-rate alto).

### Opção C — Híbrido “mínimo mensal vs comissão”

- Sem mensalidade, mas **mínimo mensal de facturação** (ex.: se as comissões do mês < 15 000, cobra-se a diferença).
- Usado por alguns processadores; menos agressivo que bloquear o registo.

---

## 5. Sugestão prática imediata

1. **Não competir com AppyPay só em preço de entrada** se a mensalidade for obrigatória a 15 000 + 2,5%.
2. Preferir **Opção A (Starter grátis + comissão)** para captar developers/PME.
3. Usar **15 000/mês** como plano pago com **comissão mais baixa**, não como porta de entrada.
4. Manter sempre a **comissão por pagamento** (banco + margem KwanzaPay) — isso é padrão de mercado e alinhado ao BAI/EMIS.
5. Na reunião com o BAI, perguntar o % real do GPO; a vossa margem = taxa ao comerciante − taxa BAI − (mensalidade amortizada).

---

## 6. Fontes

- AppyPay — [preços](https://www.appypay.co.ao/precos-1-2), [FAQs](https://www.appypay.co.ao/faqs), [termos / preçário](https://www.appypay.co.ao/termos-de-utilizacao)
- Standard Bank Angola — FTI GPO 2025 (comissão MCX 0,30%)
- FaciConnect — [planos e preços](https://faciconnect.atech.co.ao/precos.html)
- BFA — formulário adesão TPA (mensalidade equipamento + comissões)
- Paystack — [pricing](https://paystack.com/pricing)
- Flutterwave / Stripe — páginas de pricing públicas (take-rate; Billing à parte)

---

## 7. Decisão adoptada

| Pergunta | Resposta |
|----------|----------|
| O mercado GPO usa assinatura? | **Às vezes** (FaciConnect). AppyPay / Paystack / Flutterwave **não** obrigam mensalidade. |
| 15 000 AOA/mês é absurdo? | Não — FaciConnect usa o mesmo. **Não** deve ser porta de entrada com % alta. |
| O que o KwanzaPay faz? | **Opção A adoptada:** Starter grátis + comissão; planos pagos com % 1,5% → 0,7%. Ver `docs/assinaturas.md` e migrations `004` / `005`. |
