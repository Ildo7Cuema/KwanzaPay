#!/usr/bin/env bash
# Backup lógico da base Supabase / Postgres.
# Uso:
#   export DATABASE_URL='postgresql://postgres:...@db.xxx.supabase.co:5432/postgres'
#   ./scripts/backup-supabase.sh
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Defina DATABASE_URL (connection string do Supabase)." >&2
  exit 1
fi

STAMP=$(date +%F_%H%M%S)
OUT_DIR=${BACKUP_DIR:-./backups}
mkdir -p "$OUT_DIR"
FILE="$OUT_DIR/kwanzapay_${STAMP}.dump"

echo "A criar $FILE …"
pg_dump "$DATABASE_URL" --no-owner --format=custom -f "$FILE"
echo "OK ($(du -h "$FILE" | cut -f1))"
echo "Guarde este ficheiro fora do servidor de produção e teste um restauro periodicamente."
