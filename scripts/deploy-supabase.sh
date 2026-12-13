#!/usr/bin/env sh
set -eu

PROJECT_REF="sttwmfzyycwcjemxpihh"
FUNCTION_NAME="make-server-6aa5e583"
FUNCTION_ENTRYPOINT="supabase/functions/$FUNCTION_NAME/index.ts"

if [ -z "${SUPABASE_ACCESS_TOKEN:-}" ]; then
  echo "SUPABASE_ACCESS_TOKEN is required." >&2
  exit 2
fi

if [ -z "${SUPABASE_DB_PASSWORD:-}" ]; then
  echo "SUPABASE_DB_PASSWORD is required to apply migrations." >&2
  exit 2
fi

if [ ! -f "$FUNCTION_ENTRYPOINT" ]; then
  echo "Supabase function entrypoint is missing." >&2
  exit 2
fi

echo "Applying pending migrations without resetting the database..."
pnpm dlx supabase@latest db push \
  --remote="$PROJECT_REF" \
  --yes

echo "Deploying Edge Function..."
pnpm dlx supabase@latest functions deploy "$FUNCTION_NAME" \
  --remote="$PROJECT_REF" \
  --no-verify-jwt \
  --use-api \
  --yes

echo "Verifying Edge Function health..."
health_url="https://$PROJECT_REF.supabase.co/functions/v1/$FUNCTION_NAME/health"
status="$(curl -sS -o /tmp/flourish-edge-health.json -w '%{http_code}' "$health_url")"
if [ "$status" != "200" ]; then
  echo "Health check failed with HTTP $status." >&2
  exit 1
fi

echo "Supabase migrations and Edge Function deployment completed successfully."
