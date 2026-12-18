#!/usr/bin/env bash
# Builds and starts the code in /opt/jazla-staging/src on the staging server. GitHub Actions
# copies the commit there (rsync) and runs this on every push to develop
# (.github/workflows/deploy-staging.yml). By hand: /opt/jazla-staging/src/deploy/staging/deploy.sh
set -euo pipefail
ROOT=/opt/jazla-staging
exec 9>"$ROOT/deploy.lock"; flock 9   # one deploy at a time
cd "$ROOT/src/deploy/staging"
compose() { docker compose -f ../production/compose.yml -f compose.yml --env-file "$ROOT/.env" "$@"; }
compose build --pull
compose up -d --remove-orphans
docker image prune -f >/dev/null
echo "deployed $(cat "$ROOT/src/REVISION" 2>/dev/null || echo unknown)"
compose ps --format 'table {{.Service}}\t{{.Status}}'
