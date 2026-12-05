#!/usr/bin/env bash
# Deploys the latest commit of a branch (default main) on the production server.
# Run on the server: /opt/jazla/src/deploy/production/deploy.sh [branch]
# GitHub Actions runs it on every push to main (.github/workflows/deploy-production.yml).
set -euo pipefail
BRANCH="${1:-main}"
ROOT=/opt/jazla
exec 9>"$ROOT/deploy.lock"; flock 9   # one deploy at a time
cd "$ROOT/src"
git fetch --prune origin "$BRANCH"
git checkout -q -B "$BRANCH" "origin/$BRANCH"
cd deploy/production
docker compose --env-file "$ROOT/.env" build --pull
docker compose --env-file "$ROOT/.env" up -d --remove-orphans
docker image prune -f >/dev/null
echo "deployed $(git rev-parse --short HEAD) from $BRANCH"
docker compose --env-file "$ROOT/.env" ps --format 'table {{.Service}}\t{{.Status}}'
