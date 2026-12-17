#!/usr/bin/env bash
# Builds and starts the code in /opt/jazla/src on the production server. GitHub Actions copies the
# commit there (rsync) and runs this on every push to main (.github/workflows/deploy-production.yml).
# By hand, after copying a tree into /opt/jazla/src: /opt/jazla/src/deploy/production/deploy.sh
set -euo pipefail
ROOT=/opt/jazla
exec 9>"$ROOT/deploy.lock"; flock 9   # one deploy at a time
cd "$ROOT/src/deploy/production"
bash landing-switch.sh check
docker compose --env-file "$ROOT/.env" build --pull
bash landing-switch.sh auto
docker compose --env-file "$ROOT/.env" up -d --remove-orphans
docker image prune -f >/dev/null
echo "deployed $(cat "$ROOT/src/REVISION" 2>/dev/null || echo unknown)"
docker compose --env-file "$ROOT/.env" ps --format 'table {{.Service}}\t{{.Status}}'
