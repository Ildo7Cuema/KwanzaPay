# Checklist go-live — KwanzaPay

Marcar cada item antes de activar tráfego real / `sk_live_`.

## Infraestrutura

- [ ] Servidor ou cluster com CPU/RAM adequados e swap mínimo
- [ ] Docker Engine + Compose instalados (ou equivalente K8s)
- [ ] DNS `app` / `api` / `checkout` a apontar para o host
- [ ] Portas 80/443 abertas; 4000 **não** exposta publicamente se houver Caddy
- [ ] Certificados HTTPS válidos (Caddy/Let's Encrypt ou CDN)
- [ ] `CORS_ORIGIN` limitado aos domínios oficiais
- [ ] `JWT_SECRET` forte e único por ambiente
- [ ] Variáveis Supabase de **produção** (não as de staging)

## Dados e backups

- [ ] Migrations 000 + 002 + 003 aplicadas no projecto Supabase de produção
- [ ] `GET /api/v1/health` → `schema_ready: true`
- [ ] Superadmin de produção criado e password forte
- [ ] Backups diários / PITR confirmados
- [ ] Restauro de teste feito em staging nos últimos 30 dias
- [ ] RLS revisto para tabelas de pagamentos e API keys

## Segurança

- [ ] Secrets só em vault / env do servidor (nada no git)
- [ ] Rate limiting activo na API
- [ ] Helmet + HTTPS only
- [ ] Motor de pagamentos: `sk_live_` só após parceiro certificado
- [ ] Rotação de chaves de teste documentada para clientes
- [ ] Webhooks com verificação HMAC nos comerciantes piloto

## Aplicação

- [ ] `docker compose … up -d --build` sem erros
- [ ] `health/live` e `health/ready` a verde
- [ ] Login / signup / criar aplicação / pagamento sandbox no domínio prod
- [ ] Checkout `/pay/:id` no domínio de checkout
- [ ] Documentação `/docs` acessível
- [ ] OpenAPI em `/api/v1/openapi.yaml`

## Parceiros e compliance

- [ ] Contrato / credenciais EMIS ou AppyPay (quando aplicável)
- [ ] Ambiente sandbox do parceiro validado ponta a ponta
- [ ] Enquadramento jurídico / BNA revisto pela equipa legal
- [ ] Política de privacidade e termos publicados
- [ ] Contacto de suporte (email + WhatsApp) testado

## Observabilidade

- [ ] Probe externo em `health/ready` com alerta
- [ ] Agregação de logs API
- [ ] Canal de alerta (email/WhatsApp/Slack) para 5xx e downtime
- [ ] Runbook de incidente (ver `docs/operations.md`)

## Assinatura

| Papel | Nome | Data |
|-------|------|------|
| Engenharia | | |
| Operações | | |
| Produto / Legal | | |
