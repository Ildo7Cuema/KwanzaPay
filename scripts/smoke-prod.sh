#!/usr/bin/env bash
# Smoke check pós-deploy.
# Uso: API_BASE=https://api.kwanzapay.ao/api/v1 ./scripts/smoke-prod.sh
set -euo pipefail

API_BASE=${API_BASE:-http://localhost:4000/api/v1}

echo "→ health"
curl -fsS "$API_BASE/health" | head -c 400
echo
echo "→ live"
curl -fsS "$API_BASE/health/live" >/dev/null
echo "→ ready"
curl -fsS "$API_BASE/health/ready" >/dev/null
echo "→ openapi"
curl -fsS "$API_BASE/openapi.yaml" | head -n 3
echo
echo "Smoke OK"
