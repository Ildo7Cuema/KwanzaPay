# KwanzaPay — Documentação operacional

## Domínios recomendados

| Host | Função |
|------|--------|
| `app.kwanzapay.ao` | Portal (admin / developers / comerciante) |
| `api.kwanzapay.ao` | API REST `/api/v1` |
| `checkout.kwanzapay.ao` | Checkout hospedado `/pay/:id` |
| `www.kwanzapay.ao` | Redirect para `app` |

### DNS

1. Criar registos **A/AAAA** (ou CNAME) para o IP do servidor / load balancer.
2. TTL baixo (300s) durante a migração; subir depois.
3. Validar com `dig app.kwanzapay.ao +short` antes de emitir certificados.

## HTTPS

Produção usa **Caddy** (`deploy/Caddyfile`) com Let's Encrypt automático.

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Requisitos: portas **80** e **443** abertas; DNS a apontar para o host; email de contacto no Caddyfile.

Alternativa: Nginx + Certbot, Cloudflare Full Strict, ou TLS no load balancer (AWS ALB / Azure).

## Deploy com Docker

### Staging / máquina única

```bash
# Variáveis
cp .env.production.example backend/.env
# editar secrets Supabase + JWT_SECRET + CORS

docker compose up -d --build
```

- Web: `http://localhost:8080`
- API: `http://localhost:4000/api/v1/health`

### Produção (com Caddy)

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### Health

| Endpoint | Uso |
|----------|-----|
| `GET /api/v1/health` | Estado geral + schema |
| `GET /api/v1/health/live` | Liveness probe |
| `GET /api/v1/health/ready` | Readiness (503 se BD inacessível) |

## Monitorização

### Métricas / alertas mínimos

1. **Uptime**: ping `health/ready` a cada 1 min (UptimeRobot, Better Stack, Grafana Cloud).
2. **Logs API**: stdout JSON (Pino) → agregar com Docker logging driver, Loki ou CloudWatch.
3. **Taxa de erro 5xx** e latência p95 nos reverse proxies.
4. **Supabase**: alertas de disco, conexões e auth failures no dashboard.
5. **Pagamentos**: alertar se `payment.failed` sandbox/prod subir abruptamente (fase futura).

### Exemplo probe

```bash
curl -fsS https://api.kwanzapay.ao/api/v1/health/ready
```

## Backups

### Base de dados (Supabase)

1. Activar **Point-in-Time Recovery** (plano Pro+) ou backups diários do projecto.
2. Export lógico semanal (opcional):

```bash
# Requer connection string Postgres do Supabase (Settings → Database)
pg_dump "$DATABASE_URL" --no-owner --format=custom -f "kwanzapay-$(date +%F).dump"
```

3. Guardar dumps cifrados fora da região principal (S3 / Backblaze) com retenção ≥ 30 dias.
4. Testar restauro num projecto staging **antes** do go-live.

### Segredos e config

- Rodar `JWT_SECRET` e API keys apenas via secrets do host/CI.
- Nunca versionar `backend/.env`.
- Rotacionar `sk_live_` no primeiro incidente de exposição.

### Artefactos de aplicação

- Imagens Docker etiquetadas por git SHA (`kwanzapay-api:abc1234`).
- Manter as últimas 5 imagens no registry para rollback.

## Integrações com parceiros

| Provedor | Estado | Bloqueio para produção |
|----------|--------|------------------------|
| Sandbox KwanzaPay | Operacional | — |
| EMIS | Stub | Credenciais + docs oficiais |
| AppyPay | Stub | Credenciais + docs oficiais |

**Regra:** não activar `sk_live_` no motor até o primeiro adaptador real estar certificado e o checklist go-live assinado.

## Rollback rápido

```bash
docker compose pull   # ou retag imagem anterior
docker compose up -d api web
curl -fsS https://api.kwanzapay.ao/api/v1/health/ready
```

## Contactos operacionais

- Email: appkwanzapay@gmail.com  
- WhatsApp: +244 921 923 232
