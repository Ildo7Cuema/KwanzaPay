# KwanzaPay — Auditoria de Produção, Legal (BNA/EMIS) e Monetização

**Data:** 2026-03-07  
**Versão analisada:** estado actual do repositório (ETAPAS 1–7 concluídas no README)  
**Veredicto go-live:** **NOT READY FOR PRODUCTION**

> Este documento é uma orientação técnica e de negócio com base no código, na documentação do projecto e em normativos públicos do BNA/EMIS. **Não substitui aconselhamento jurídico.** Antes de processar fundos reais, consulte um advogado especializado em serviços financeiros em Angola e confirme o enquadramento com o BNA e o banco adquirente.

---

## 1. Resumo executivo

O KwanzaPay é uma **fundação sólida de gateway de pagamentos** (estilo Stripe) para Angola (AOA): auth multi-papel, aplicações, API keys hashed, motor de pagamentos com máquina de estados, checkout hospedado, webhooks HMAC, Docker/Caddy, SDK e docs. O sandbox funciona ponta a ponta.

**O que ainda impede produção real (`sk_live_`):**

1. **Não existe provedor real** — EMIS e AppyPay são stubs; chaves live estão bloqueadas de propósito.
2. **Riscos de segurança bloqueantes** — `/auth/dev-login` sem guarda de ambiente; webhooks com secret previsível; credenciais sensíveis em ficheiros locais.
3. **Sem KYC/AML, liquidação, nem compliance operacional** — comerciantes ficam activos sem verificação; fees existem no schema mas não são aplicados.
4. **Sem enquadramento regulatório fechado** — processar pagamentos reais em Angola exige autorização BNA e/ou parceria com banco/PSP/EMIS (GPO).
5. **Ops incompleta** — webhooks sem retries, sem monitorização real, backups manuais, testes mínimos.

**Caminho recomendado:** lançar em **3 fases** — (A) software/SaaS sandbox + piloto técnico, (B) parceria PST/banco/PSP para dinheiro real, (C) licença própria SPSP quando o volume justificar o capital.

**Decisão de parceiro (actualizada):** liquidação via **GPO EMIS com Banco BAI** como banco de apoio. Guia operacional: [parceiro-bai-gpo.md](./parceiro-bai-gpo.md).

---

## 2. O que a aplicação já tem (bom)

| Área | Estado |
|------|--------|
| Auth portal (Supabase) + RBAC | Implementado |
| Applications + API keys (`sk_test_` / `sk_live_`) hashed | Implementado |
| Motor de pagamentos + idempotência + state machine | Implementado |
| Checkout hospedado `/pay/:id` | Implementado (sandbox) |
| Webhooks outbound (estrutura HMAC) | Parcial |
| Admin (users, fees config) | Implementado |
| Health live/ready | Implementado |
| Docker + Caddy HTTPS + smoke/backup scripts | Implementado |
| OpenAPI + SDK + exemplos | Implementado |
| Docs ops / go-live / security review | Existem |
| Bloqueio `PRODUCTION_DISABLED` para `sk_live_` | Correcto |

Planos já modelados na base:

| Plano | Mensalidade | Comissão | Fixo | Limite volume/mês |
|-------|-------------|----------|------|-------------------|
| Starter | 0 AOA | 2,5% | 50 AOA | 5 000 000 AOA |
| Professional | 25 000 AOA | 2,0% | 35 AOA | 50 000 000 AOA |
| Business | 75 000 AOA | 1,5% | 25 AOA | 250 000 000 AOA |
| Enterprise | Negociado | 1,0% | 0 | Ilimitado |

---

## 3. Veredicto e gaps reais para produção

### 3.1 Bloqueadores (corrigir antes de qualquer tráfego público “quase-prod”)

| ID | Problema | Impacto |
|----|----------|---------|
| B1 | `POST /auth/dev-login` activo sem guarda `NODE_ENV` | Qualquer pessoa pode obter JWT e aceder a APIs de comerciante |
| B2 | Secrets/service role em `.env` local; risco se o projecto for partilhado/commitado | Compromisso total da base Supabase |
| B3 | Secret de webhook derivado de hash / fallback estático `kwanzapay_sandbox_secret` | Assinaturas forjáveis; comerciantes não conseguem verificar com segurança |
| B4 | Adaptadores EMIS/AppyPay não implementados; sem webhooks inbound do provedor | Impossível cobrar AOA reais |
| B5 | Sem KYC; comerciante criado como `active` no primeiro login | Risco regulatório e de fraude |
| B6 | Sem contrato/credenciais com banco + EMIS (GPO) ou PSP licenciado | Sem canal legal de liquidação |

### 3.2 Alto (antes de `sk_live_`)

- Password policy fraca; email auto-confirmado; sem MFA (crítico para admin/superadmin)
- `audit_logs` existe mas **não é escrito** nas acções admin
- `JWT_SECRET` com default fraco e sem falha no arranque em produção
- Webhooks: sem timeout, retries, fila, tabela de deliveries; entrega bloqueia o fluxo de pagamento
- Sem API para comerciantes criarem/gerirem endpoints de webhook
- Graceful shutdown ausente
- Fees (`fee_configs` / `plans`) **não aplicados** ao pagamento
- Sem refunds na API pública
- Checkout público sem token de curta duração (aceitável só em sandbox)

### 3.3 Médio / profissionalização

- Rate limit só global (in-memory); Redis declarado mas não usado
- Migrations manuais (SQL Editor); risco de drift
- Contentores a correr como root
- CI sem `npm audit`, secret scan, lint, deploy
- Sem termos, privacidade, retenção de dados
- Sem métricas/Sentry/alertas reais (só recomendações em docs)
- Grants largos a `anon`/`authenticated` (confiança excessiva no RLS)
- Testes: poucos no backend; zero frontend/e2e/carga

---

## 4. Enquadramento legal e operacional em Angola

### 4.1 Normativos relevantes (fontes públicas)

| Diploma | O que define |
|---------|--------------|
| **Lei n.º 40/20** (Sistema de Pagamentos) | Autorização BNA para sociedades prestadoras de serviços de pagamento; documentação do pedido (estatutos, plano de actividades, previsões 3 anos, controlos, AML, protecção de dados, etc.) |
| **Aviso BNA n.º 02/2022** | Classes de SPSP; lista de serviços de pagamento (execução, acquiring, moeda electrónica, remessas, iniciação, informação de contas, **sub-adquirente**, etc.) |
| **Aviso BNA n.º 04/2024** | Capital social mínimo SPSP |
| **Aviso BNA n.º 1/26** (Jan/2026) | Regras para **Adquirente não bancário** e **Subadquirente** |
| **EMIS — GPO / Multicaixa Express** | Gateway de Pagamento Online; adesão tipicamente via **banco** onde a empresa tem conta empresarial |

**Capitais mínimos SPSP (Aviso 04/2024):**

| Classe | Capital mínimo |
|--------|----------------|
| Principal | 70 000 000 AOA |
| Standard Classe 1 | 40 000 000 AOA |
| Standard Classe 2 | 25 000 000 AOA |
| Remessa de valores | 70 000 000 AOA |
| Iniciação de pagamento | 25 000 000 AOA |
| Informação sobre contas | 20 000 000 AOA |

Prazo médio referido pelo BNA para processos de autorização: **~6 meses** (orientação, não prazo legal fixo). Existem ~19 entidades no registo SPSP (inclui, por exemplo, AppyPay).

### 4.2 Como a EMIS / Multicaixa Express encaixa

Na prática, o GPO (Gateway de Pagamentos Online) da EMIS:

1. Empresa constitui-se e abre **conta empresarial** num banco participante.
2. Pede adesão ao GPO **no banco** (não “directamente no balcão da EMIS” como primeiro passo).
3. Banco + EMIS tratam contrato, meios (MCX Express, QR, cartões nacionais, etc.).
4. Escolhe integração: **iFrame** (rápida) ou **API** (completa, com certificação e inspecção de segurança).
5. Ambiente de testes → validação → credenciais de produção.
6. Existe a figura **PST-SP** (Prestador de Serviços Técnicos): entidade que desenvolve, testa e certifica comerciantes com **módulos/soluções certificadas pela EMIS** até produção.

**Implicação para o KwanzaPay:** o produto encaixa naturalmente como **plataforma de orquestração / PST** que unifica API, checkout e webhooks, enquanto a liquidação passa por banco + EMIS ou por um PSP já licenciado (ex.: AppyPay).

### 4.3 Três vias estratégicas (do mais rápido ao mais ambicioso)

```text
VIA 1 — Software / orquestração (rápida)
  Comerciante tem o próprio contrato GPO no banco
  KwanzaPay = API unificada + checkout + webhooks + painéis
  Sem custodiar fundos → menos risco regulatório
  Monetização: assinatura + fee de software

VIA 2 — Parceria PST / banco / PSP (recomendada para dinheiro real)
  Contrato com banco + certificação EMIS (módulo PST)
  OU white-label / API de PSP licenciado (ex. AppyPay)
  KwanzaPay agrega comerciantes sob regras do parceiro
  Monetização: comissão (spread) + assinatura

VIA 3 — Licença SPSP própria (longo prazo)
  Capital 25–70M AOA + dossier BNA + AML/KYC + auditoria
  Controlo total da cadeia e margens
  Só faz sentido com volume e capital
```

**Recomendação:** começar pela **Via 1 + Via 2 em paralelo**. Não abra `sk_live_` nem custodie fundos sem parecer jurídico escrito.

### 4.4 Checklist legal / compliance (passo a passo)

1. Constituir sociedade comercial angolana (ou validar a existente) com objecto social adequado.
2. Abrir conta empresarial no banco escolhido (Access, BAI, BIC, BCS, etc. — confirmar quem oferece GPO).
3. Contratar advogado financeiro: parecer sobre se o KwanzaPay, no modelo pretendido, é:
   - só software,
   - PST/técnico,
   - subadquirente,
   - ou SPSP sujeito a autorização.
4. Se Via 2: pedir reunião com gerente de empresas do banco + área digital/acquiring; submeter formulário GPO; pedir contacto EMIS para certificação de solução/PST.
5. Em paralelo: contactar PSP licenciados (ex. AppyPay) para parceria de API / white-label.
6. Preparar políticas internas: KYC comerciante, AML/CFT, privacidade (Lei de Protecção de Dados aplicável), termos de uso, SLA, gestão de reclamações, retenção de logs.
7. Se Via 3: montar dossier Lei 40/20 art. 12 + capital realizado + organigrama + previsões 3 anos + controlos TI/segurança + compliance officer.
8. Nunca activar liquidação real sem: contrato assinado, ambiente de testes do parceiro validado, e parecer jurídico.

---

## 5. O que falta tecnicamente — roadmap por fases

### Fase 0 — Higiene de segurança (1–3 dias) — OBRIGATÓRIO

1. Remover ou proteger `POST /auth/dev-login` com `if (process.env.NODE_ENV === 'production') return 404`.
2. Falhar o arranque se `JWT_SECRET` for o default ou curto demais em produção.
3. Rodar passwords do superadmin e **rodar a service role / secret key do Supabase** (assumir comprometida se já circulou).
4. Garantir `.env` nunca entra em git/backups públicos; usar secrets no servidor.
5. Remover passwords hardcoded de scripts de seed; ler de env/prompt.
6. Corrigir webhook secret: gerar `whsec_...` aleatório por endpoint, mostrar **uma vez**, guardar só hash; assinar com o secret em claro só na memória na criação; usar `crypto.timingSafeEqual`.

### Fase 1 — Produto “profissional” em sandbox (2–4 semanas)

1. CRUD de webhook endpoints na API + UI developers.
2. Fila de deliveries (Redis/BullMQ ou tabela + worker): retries, backoff, timeout, dead-letter.
3. Aplicar `plans` / `fee_configs` no create/confirm payment; mostrar fee no painel comerciante.
4. KYC mínimo: NIF + documentos + status `pending` até aprovação admin (bloquear `sk_live_` e talvez criar apps até `active`).
5. Escrever em `audit_logs` (login admin, mudança de role, fees, suspensões, criação de keys).
6. Email verification real; rate limit específico em `/auth/login`; MFA para admin.
7. Token de checkout de curta duração; expiração de payments + job.
8. Endpoints de refund (sandbox primeiro).
9. Páginas públicas: Termos, Privacidade, Contacto/suporte.
10. Landing / onboarding comerciante mais profissional (branding, docs, pricing).
11. Testes: cobrir auth, payments, webhooks; smoke e2e crítico; CI com lint + audit.

### Fase 2 — Integração real (4–12 semanas, depende do parceiro)

1. Obter documentação e credenciais sandbox do banco/EMIS ou AppyPay.
2. Implementar `EmisAdapter` ou `AppyPayAdapter` **só com docs oficiais** (nunca inventar endpoints).
3. Webhooks **inbound** do provedor + verificação de assinatura.
4. Mapear estados externos → state machine interna.
5. Reconciliação diária (ficheiro/API do adquirente vs `payments`).
6. Certificação EMIS (API/iFrame/PST) + testes de segurança exigidos.
7. Piloto com 3–10 comerciantes amigos em volume baixo.
8. Só então: desbloquear `sk_live_` atrás de feature flag + comerciante KYC `active` + provider health.

### Fase 3 — Produção operacional (em paralelo com Fase 2)

1. Domínios `app` / `api` / `checkout` + Caddy HTTPS.
2. Supabase project dedicado de produção; migrations aplicadas e versionadas.
3. Backups automáticos + teste de restore mensal.
4. Monitorização: uptime em `/health/ready`, logs agregados, alertas 5xx/p95, Sentry.
5. Graceful shutdown; contentor non-root; rate limit partilhado (Redis).
6. Runbook de incidente; contactos 24/7; canal de suporte.
7. Assinar o [go-live-checklist.md](./go-live-checklist.md).

### Fase 4 — Escala / licença própria (opcional, 6–18+ meses)

1. Volume e margem estáveis na Via 2.
2. Capital + dossier SPSP.
3. Compliance officer, auditorias, segregação de fundos se aplicável.
4. Produtos avançados: payouts, split payments, marketplace, recorrência.

---

## 6. Como ganhar dinheiro com o KwanzaPay

### 6.1 Modelos recomendados (híbrido)

O schema já aponta para o modelo correcto do mercado: **assinatura + comissão**.

| Modelo | Como funciona | Quando usar |
|--------|---------------|-------------|
| **Assinatura (SaaS)** | Mensalidade por plano (Professional/Business) | Via 1 (só software); receita previsível |
| **Comissão (take rate)** | % + valor fixo por pagamento bem-sucedido | Via 2 (quando há fluxo real); escala com GMV |
| **Setup / onboarding** | Taxa única por comerciante ou certificação | Cobrir KYC + integração |
| **Enterprise** | Contrato anual + SLA + fee negociado | Bancos, ISPs, marketplaces, grandes retalhistas |
| **PST / white-label** | Licença da plataforma a bancos ou ISVs | Escala B2B2C |

**Sugestão prática de go-to-market:**

1. **Starter gratuito** (0 AOA/mês, comissão mais alta 2,5% + 50) — atrair developers e PMEs.
2. **Professional / Business** — baixar % e subir mensalidade; quem tem volume migra sozinho.
3. **Spread sobre o adquirente:** se o banco/EMIS/PSP cobram, por exemplo, ~1,5%, o KwanzaPay cobra 2,5% ao comerciante e fica ~1% (exemplo ilustrativo — negociar números reais com o parceiro).
4. **Nunca** prometa taxas sem contrato do adquirente fechado.

### 6.2 Exemplo ilustrativo de receita

Hipótese (não é previsão): 200 comerciantes activos, GMV médio 2 000 000 AOA/mês, take rate líquido do KwanzaPay 1,0% após custo do adquirente.

- Comissão líquida: 200 × 2 000 000 × 1% = **4 000 000 AOA/mês**
- Se 40 estão no Professional (25 000): + **1 000 000 AOA/mês**
- Total ilustrativo ≈ **5 000 000 AOA/mês** antes de custos operacionais

Ajustar com: churn, chargebacks, suporte, infra, compliance e margem real do contrato EMIS/banco/PSP.

### 6.3 O que *não* fazer para monetizar

- Não activar live payments “só para testar com amigos” sem contrato.
- Não custodiar saldos de comerciantes sem licença/parecer.
- Não copiar APIs EMIS/ProxyPay/AppyPay sem contrato (risco legal e de certificação).

---

## 7. Plano de acção imediato (próximas 30 dias)

### Semana 1 — Segurança e legal kickoff

- [ ] Corrigir B1–B3 (dev-login, JWT, webhook secrets)
- [ ] Rodar secrets Supabase + password superadmin
- [ ] Marcar reunião com advogado + gerente de empresas do banco
- [ ] Contactar 1–2 PSPs / área digital do banco sobre GPO/PST

### Semana 2 — Produto cobrável em sandbox

- [ ] Webhook CRUD + deliveries com retry
- [ ] Aplicar fees aos pagamentos sandbox
- [ ] KYC pending → active no admin
- [ ] Termos + Privacidade

### Semana 3 — Parceria e piloto técnico

- [ ] Receber docs sandbox do parceiro escolhido
- [ ] Começar adaptador real + webhooks inbound
- [ ] Definir pricing público alinhado ao custo do adquirente

### Semana 4 — Ops e evidências

- [ ] Staging com Docker + domínio de teste + HTTPS
- [ ] Backup + restore drill
- [ ] Alertas básicos de health
- [ ] Actualizar este documento com decisões (Via 1/2/3) e parecer jurídico

---

## 8. Critérios objectivos para dizer “pronto para produção”

Só marcar **READY** quando **todos** forem verdadeiros:

1. Parecer jurídico escrito sobre o modelo escolhido.
2. Contrato com banco/EMIS e/ou PSP licenciado + certificação do ambiente.
3. Adaptador real + reconciliação + refunds básicos em produção.
4. Bloqueadores de segurança B1–B3 resolvidos e re-testados.
5. KYC obrigatório antes de `sk_live_`.
6. Webhooks fiáveis (secret correcto + retries + logs).
7. Fees aplicados e facturação/cobrança aos comerciantes definida.
8. Monitorização, backups e restore comprovados.
9. Termos, privacidade e suporte activos.
10. Checklist [go-live-checklist.md](./go-live-checklist.md) assinado por Engenharia, Ops e Legal.

---

## 9. Referências internas e externas

**Internas**

- [go-live-checklist.md](./go-live-checklist.md)
- [operations.md](./operations.md)
- [integrations.md](./integrations.md)
- [security-review-etapa6.md](./security-review-etapa6.md)
- [architecture.md](./architecture.md)

**Externas (consulta)**

- BNA — Aviso n.º 02/2022 (Prestação de Serviços de Pagamento)
- BNA — Aviso n.º 04/2024 (Capital social mínimo IFNB / SPSP)
- BNA — Aviso n.º 1/26 (Adquirente não bancário e Subadquirente)
- Lei n.º 40/20 — Sistema de Pagamentos de Angola
- Formulários GPO de bancos (ex. Access Bank / BCS) — modalidades iFrame, API, PST-SP
- Registo de SPSP / análises de licenciamento (ex. Afriset Fintech)

---

## 10. Conclusão

O KwanzaPay **já é um produto técnico credível em sandbox**. O que falta para o tornar “muito profissional” e apto a produção **não é só mais UI** — é fechar **segurança**, **fiabilidade de webhooks**, **KYC**, **parceiro de liquidação (banco/EMIS/PSP)**, **enquadramento BNA** e **ops de produção**.

A forma mais rápida e realista de gerar receita é o **híbrido assinatura + comissão**, começando como plataforma de software/PST parceira do sistema Multicaixa (GPO), e só depois investir numa licença SPSP própria se o volume o justificar.
