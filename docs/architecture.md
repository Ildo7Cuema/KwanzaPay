# KwanzaPay — Arquitectura Técnica

## Visão geral

O KwanzaPay é uma plataforma de agregação e orquestração de pagamentos digitais para Angola. A arquitectura separa claramente:

1. **Frontend** — interfaces Admin, Portal de Desenvolvedores, Painel do Comerciante e Checkout
2. **Backend API** — autenticação, autorização, domínio de negócio e orquestração
3. **Payment Engine** — motor de pagamentos independente dos provedores
4. **Provider Adapters** — adaptadores por provedor (Sandbox, EMIS, AppyPay, etc.)
5. **PostgreSQL (Supabase)** — persistência, Auth e RLS multi-tenant
6. **Redis** — filas de webhooks e rate limiting (quando necessário)

```text
┌─────────────┐   ┌──────────────────┐   ┌────────────────────┐
│  Frontend   │──▶│  Backend API     │──▶│  Payment Engine    │
│  (React)    │   │  /api/v1         │   │  + State Machine   │
└─────────────┘   └──────────────────┘   └─────────┬──────────┘
                                                   │
                                      ┌────────────▼────────────┐
                                      │  Provider Adapters      │
                                      │  Sandbox | EMIS | ...   │
                                      └────────────┬────────────┘
                                                   │
                      ┌──────────────┬─────────────┴──────────┐
                      ▼              ▼                        ▼
                 PostgreSQL       Redis                  Webhooks
                 (Supabase)     (queues)              (HMAC-SHA256)
```

## Princípios

- Segredos, chaves privadas e lógica financeira sensível **apenas no backend**
- Isolamento multi-tenant: um comerciante só acede aos seus dados
- Sandbox e Production rigorosamente separados (credenciais e registos)
- Transição de estados de pagamento controlada por máquina de estados
- Adaptadores de provedores com contrato comum; sem inventar APIs financeiras
- Service Role Key do Supabase nunca no cliente

## Glossário (linguagem do produto)

| Em português (UI e docs) | No código / base de dados (interno) |
|--------------------------|-------------------------------------|
| Comerciante | role `merchant`, tabelas `merchants`, campo `merchant_id` |
| Desenvolvedor | role `developer` |
| Painel do comerciante | rota `/comerciante` (redirect de `/merchant`) |

Nos textos do produto e documentação usamos sempre **comerciante**. Os identificadores técnicos em inglês mantêm-se para não quebrar a API e as migrations.

## Áreas da aplicação

| Área | Audiência | Responsabilidade |
|------|-----------|------------------|
| Administração | Operadores KwanzaPay | Controlo global, provedores, taxas, auditoria |
| Desenvolvedores | Desenvolvedores | Apps, API keys, webhooks, documentação |
| Comerciantes | Empresas | Financeiro, transacções, relatórios |
| Checkout | Pagadores finais | Página hospedada de pagamento |

## Ambientes

| Ambiente | Prefixo de chaves | Dados |
|----------|-------------------|-------|
| Sandbox | `pk_test_`, `sk_test_` | Fictícios, sem dinheiro real |
| Production | `pk_live_`, `sk_live_` | Reais, com confirmação do provedor |

## Segurança (limites)

- Autenticação: Supabase Auth + JWT de sessão; API Keys para integrações
- Autorização por roles/permissions
- Rate limiting e idempotência em operações financeiras
- Credenciais de provedores encriptadas em repouso
- Webhooks com HMAC-SHA256, timestamp e protecção anti-replay
- Sem armazenamento de dados completos de cartão (PCI DSS)

## Dependências externas

- **Supabase** — Auth, PostgreSQL, Storage
- **Provedores financeiros** — apenas via adaptadores oficiais quando houver documentação/credenciais
- **Redis** — opcional na fundação; obrigatório para filas em escala

## Decisões

| Decisão | Escolha | Motivo |
|---------|---------|--------|
| Linguagem | JavaScript (ESM) | Requisito do produto |
| Frontend | React + Vite + Tailwind | Stack obrigatória |
| Estado global | Zustand + TanStack Query | Cache servidor + UI local |
| API | REST versionada `/api/v1` | Simplicidade e adopção |
| Auth app | Supabase Auth | RLS nativo + menos boilerplate |
| Auth API | Secret Key hash + JWT curto | Separação portal vs integração |
| Motor | Módulo interno Express | Controlo total do fluxo |

## Pendências de integração

Adaptadores EMIS/AppyPay: estrutura apenas até existir documentação oficial e credenciais autorizadas. SandboxAdapter é o único adaptador operacional na fundação.
