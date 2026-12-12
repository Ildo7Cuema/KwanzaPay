# Parceiro escolhido: GPO via Banco BAI (plataforma agregadora)

**Versão para reunião (imprimir):** [Briefing-Reuniao-BAI-KwanzaPay-GPO.docx](./Briefing-Reuniao-BAI-KwanzaPay-GPO.docx)  
Regenerar o Word: `node scripts/_docx-build/gerar-briefing-bai.js`

## Visão de produto (decidida)

> O parceiro **não precisa** pedir GPO no banco dele.  
> Basta **cadastrar-se no KwanzaPay** (com conta para receber).  
> O **KwanzaPay gera** as credenciais / “GPO lógico” (chaves API, checkout, webhooks) para integrar na aplicação.  
> Os pagamentos devem chegar à **conta bancária do parceiro** (IBAN dele, em qualquer banco).

Isto é o modelo de **plataforma agregadora / sub-adquirente técnico**:

| Quem | O que faz |
|------|-----------|
| **Parceiro (comerciante)** | Cadastro + KYC + indica IBAN; integra `sk_test_` / `sk_live_` na app |
| **KwanzaPay** | Tem o contrato GPO com o BAI/EMIS; gera as chaves; orquestra pagamentos; cobra fee |
| **BAI + EMIS** | Processam o Multicaixa Express sob o GPO do KwanzaPay (ou estrutura de sub-comerciantes acordada) |
| **Conta do parceiro** | Destino final do valor (após liquidação / payout) |

```text
Parceiro cadastra-se no KwanzaPay
        │  (NIF, KYC, IBAN — sem pedir GPO no banco dele)
        ▼
KwanzaPay aprova e gera chaves + checkout
        │
Cliente paga na app do parceiro (MCX Express via GPO)
        │
GPO EMIS  ──►  processado sob o acordo KwanzaPay ↔ BAI
        │
Valor creditado ao parceiro no IBAN indicado
        │  (directo se o BAI permitir sub-comerciante;
        │   ou via conta de liquidação KwanzaPay + payout)
        ▼
KwanzaPay retém a sua comissão / factura a assinatura
```

> O GPO físico/contratual junto da EMIS fica com o **KwanzaPay + BAI**.  
> O que o parceiro chama “o meu GPO” no dia a dia são as **credenciais KwanzaPay** — não um segundo pedido GPO no BFA/BIC/etc.

**Importante:** não implementar endpoints da API GPO até receber documentação e credenciais oficiais do BAI/EMIS. O `EmisAdapter` permanece stub até lá. Isto **não substitui parecer jurídico** — o modelo toca acquiring / subadquirência (Aviso BNA n.º 1/26 e regime SPSP).

---

## 1. O que pedir ao BAI (alinhado com esta visão)

No gestor de empresas, explique o produto em uma frase:

> “Somos uma plataforma: os nossos clientes cadastram-se connosco, **não pedem GPO no banco deles**, e querem receber no **IBAN deles**. Nós pedimos **um GPO (API) para a KwanzaPay** e precisamos de vosso apoio para **onboarding de sub-comerciantes / liquidação para IBAN de terceiros**.”

Peça explicitamente:

1. **GPO / Multicaixa Express** para a empresa **KwanzaPay** (API + ambiente de testes).
2. Se o BAI/EMIS permitem **marketplace / sub-comerciantes** (vários estabelecimentos / IBANs sob o vosso GPO).
3. Como fazer **payout** para IBAN noutro banco (SPI / transferência) se a liquidação GPO cair primeiro na conta KwanzaPay.
4. Preçário, prazos D+, chargebacks, KYC mínimo exigido aos vossos sub-comerciantes.
5. Diferença face ao **BAI PAGA** (não confundir; GPO EMIS é o alvo).

Contactos: BAI **924 100 100** · EMIS **+244 923 168 840** / WhatsApp **+244 959 168 840**.

---

## 2. Modelos — o teu modelo é o C

### Modelo A — Só KwanzaPay recebe (piloto técnico)

GPO só na conta KwanzaPay; parceiros são saldos internos; tu pagas depois. Rápido para testar API, **não** é o produto final sem licença/parecer.

### Modelo B — Cada um pede GPO no seu banco

Parceiro vai ao BAI/BFA/… pedir GPO. **Rejeitado pela visão de produto** — cria fricção que queres evitar.

### Modelo C — KwanzaPay gera o GPO aos parceiros (escolhido)

- Parceiro: cadastro KwanzaPay + conta para receber (idealmente **conta empresa**).
- **Não** solicita GPO no banco de origem.
- KwanzaPay (com BAI) é quem tem o GPO real.
- KwanzaPay emite chaves / terminal virtual lógico por parceiro.
- Valor acaba no IBAN do parceiro.

Este é o modelo **Stripe-like** no mercado angolano: uma integração, muitos negócios, liquidação nas contas deles.

---

## 2.1 Como o dinheiro chega à conta do parceiro (dois caminhos honestos)

O utilizador vê: “paguei na loja X → o dinheiro caiu na conta da loja X”.  
Por baixo, o BAI só costuma liquidar GPO para contas/IDs ligados ao contrato. Por isso há duas variantes a negociar:

### Caminho C1 — Sub-comerciante / multi-estabelecimento no BAI (preferível)

Se o BAI permitir criar **estabelecimentos/sub-IDs** sob o GPO KwanzaPay, cada um com IBAN do parceiro:

- Liquidação GPO → **directa** (ou quase) no IBAN do parceiro.
- KwanzaPay cobra fee por factura ou por split acordado.

### Caminho C2 — Conta de liquidação KwanzaPay + payout (mais comum no início)

1. Pagamento MCX Express confirma-se no GPO do KwanzaPay.
2. BAI credita a **conta empresarial KwanzaPay** (menos a taxa do banco).
3. KwanzaPay faz **payout** automático para o IBAN do parceiro (qualquer banco), menos a comissão KwanzaPay.

Para o parceiro continua a parecer “directo”. Para o regulador, podes estar a **custodiar/repassar fundos** → exige enquadramento (SPSP, subadquirente sob instituição habilitada, ou contrato explícito com o BAI). **Confirma com advogado + BAI antes de produção.**

```text
                    ┌──────────────────────────┐
                    │        KwanzaPay         │
                    │  Cadastro · KYC · Keys   │
                    │  Checkout · Webhooks     │
                    │  GPO master (via BAI)    │
                    └────────────┬─────────────┘
                                 │
                                 ▼
                           GPO EMIS / MCX
                                 │
              ┌──────────────────┴──────────────────┐
              ▼                                     ▼
     C1: crédito no IBAN                   C2: conta KwanzaPay
         do parceiro                            no BAI
         (se BAI permitir)                          │
                                                    ▼
                                            payout → IBAN
                                            do parceiro
                                            (qualquer banco)
```

---

## 2.2 Experiência do parceiro (o que queres no produto)

1. Regista-se no KwanzaPay (empresa / developer).
2. Envia KYC (NIF, documentos). **Recomendado: conta empresa** — bancos e AML raramente aceitam actividade comercial só com conta particular; “ou não” (só particular) deve ser excepção e validada com o BAI.
3. Indica **IBAN de recebimento** (BAI, BFA, BIC, Access, … — qualquer um).
4. KwanzaPay aprova → gera automaticamente:
   - aplicação + `pk_` / `sk_`
   - link de checkout
   - webhooks
5. Integra na app **só com a API KwanzaPay** (nunca fala com EMIS/BAI).
6. Clientes pagam com Multicaixa Express.
7. Vê o dinheiro na **sua** conta; no painel vê estados e volumes.
8. Paga ao KwanzaPay a assinatura / comissão (retida no payout ou facturada).

### Conta empresa vs particular

| Situação | Recomendação |
|----------|--------------|
| Conta **empresa** + NIF válido | Caminho normal para activar recebimentos |
| Só conta **particular** | Possível só se o BAI/compliance aceitarem ENI/actividade comercial nessa conta; senão pedir abertura de conta empresa |
| Sem conta nenhuma | Não há para onde liquidar — bloquear activação live até haver IBAN |

---

## 2.3 O que dizer na reunião com o BAI

- “Os nossos parceiros **não** vão ao balcão pedir GPO.”
- “Nós pedimos **um GPO API** para a KwanzaPay.”
- “Precisamos de onboarding de **muitos sub-comerciantes** e crédito no **IBAN deles** (inclusive noutros bancos).”
- “Qual o caminho suportado: multi-estabelecimento (C1) ou liquidação na nossa conta + payout (C2)?”
- “Que KYC mínimo devemos exigir e reportar-vos?”
- “Podemos ser enquadrados como PST-SP / subadquirente sob o vosso acquiring?”

### Riscos a não esconder

1. Sem acordo BAI/BNA adequado, **não actives** `sk_live_` com dinheiro real de terceiros.
2. Payout (C2) implica controlos de saldo, filas, reconciliação e possível capital/licença.
3. Chargebacks e fraude: a responsabilidade comercial costuma cair no adquirente / plataforma — define contrato com o parceiro.
4. Marketing pode dizer “GPO em minutos”; compliance deve dizer “sujeito a KYC e regras do banco parceiro”.

---

## 3. Modalidades de integração GPO (EMIS)

| Modalidade | Quando usar no KwanzaPay | Certificação |
|------------|--------------------------|--------------|
| **iFrame** | MVP rápido no checkout hospedado | Mais simples — tags + testes de conforto |
| **API** | Produto profissional (SDK, estados, webhooks) | Mais exigente — certificação + **inspecção de segurança** |
| **PST-SP** | Plataforma multi-comerciante | Certificação do módulo; KwanzaPay onboa comerciantes |

**Recomendação de sequência:**

1. Começar pedido BAI pedindo **API + ambiente de testes** (mesmo que o piloto inicial use iFrame).
2. Implementar primeiro um caminho **iFrame no checkout** se a certificação API atrasar.
3. Evoluir o `EmisAdapter` para **API completa** quando a documentação oficial chegar.
4. Em paralelo, alinhar com o BAI/EMIS o estatuto **PST-SP** se o objectivo for multi-comerciante.

Meios de pagamento GPO típicos (MCX Express):

- Pagamento por **número de telemóvel** (app MCX Express).
- Pagamento por **QR dinâmico** (valor por compra) ou **QR estático**.

---

## 4. Passo a passo de adesão no BAI

### Pré-requisitos

- [ ] Sociedade constituída com NIF válido
- [ ] Conta **empresarial** activa no **BAI** (conta pessoal normalmente não serve)
- [ ] Dados de assinantes da conta actualizados no banco
- [ ] URL do site / app (ex.: `https://checkout.kwanzapay.ao`)
- [ ] Email e telemóvel do responsável técnico e do responsável comercial
- [ ] Confirmar Modelo C (agregador) com o BAI + parecer jurídico

### No banco (adesão GPO da **empresa KwanzaPay**)

1. Agendar reunião com o **gestor de empresas** do BAI.
2. Solicitar GPO / Multicaixa Express **API** para a KwanzaPay + capacidade de **sub-comerciantes / payout**.
3. Preencher formulário GPO (dados KwanzaPay, IBAN KwanzaPay, URL da plataforma).
4. Pedir por escrito: preçário, D+, sandbox, docs API, KYC dos parceiros, C1 vs C2, chargebacks.
5. Assinar contrato.
6. Activação do ID Comerciante / Estabelecimento **da KwanzaPay**.

### Depois da aprovação

7. Credenciais de teste → implementar `EmisAdapter` + checkout.
8. Certificação EMIS/BAI.
9. Desenhar no produto: KYC parceiro → IBAN → geração automática de chaves → payout/reconciliação.
10. Credenciais de produção.
11. Só então: `sk_live_` + parceiros reais em volume baixo.

---

## 5. O que pedir na reunião (checklist de perguntas)

1. GPO EMIS (MCX Express) **API** para a conta empresarial **KwanzaPay**?
2. Parceiros podem **não** pedir GPO no banco deles e mesmo assim receber no IBAN próprio?
3. Preferem **sub-comerciantes (C1)** ou **liquidação na nossa conta + payout (C2)**?
4. Preçário por transacção e prazo D+?
5. Payout para IBAN noutro banco: como, custo, prazo?
6. KYC mínimo (empresa vs particular/ENI)?
7. Enquadramento: PST-SP, subadquirente, outro?
8. Sandbox + certificação: prazos e contactos?
9. Callbacks/webhooks de confirmação?
10. Overlap com BAI PAGA?

---

## 6. Impacto no código KwanzaPay (depois das credenciais)

| Peça | Acção |
|------|--------|
| `EmisAdapter` | Um GPO master (credenciais KwanzaPay); pagamentos etiquetados por `comerciante_id` |
| Onboarding | KYC + IBAN do parceiro; **sem** fluxo “pede GPO no teu banco” |
| Checkout | MCX Express telemóvel/QR ou iFrame oficial |
| Webhooks inbound | Callbacks GPO → state machine → notificar parceiro |
| Payout / fees | Se C2: fila de transferência para IBAN; reter comissão |
| Env | Credenciais GPO só no servidor |

Até lá: manter sandbox; **não inventar** URLs/payloads da API GPO.

---

## 7. Monetização (Modelo C)

1. Custo base = taxa BAI/EMIS (+ payout se C2).
2. Cobrar ao parceiro plano (ex. 2,5% + 50 AOA) e/ou assinatura.
3. Margem ≈ taxa KwanzaPay − taxa BAI − payout − ops.
4. No C2, reter comissão no payout (parceiro recebe líquido).
5. Assinatura Professional/Business = receita previsível.

---

## 8. Estado actual no repositório

| Item | Estado |
|------|--------|
| Visão Modelo C (agregador) | Documentada neste ficheiro |
| Conta empresarial BAI (KwanzaPay) | A confirmar |
| Acordo sub-comerciante / payout | Pendente reunião BAI |
| Credenciais sandbox GPO | Pendente |
| `EmisAdapter` real | Stub |
| `sk_live_` | Bloqueado de propósito |

Quando o BAI responder C1 vs C2, regista a decisão aqui — **sem** secrets no git.
