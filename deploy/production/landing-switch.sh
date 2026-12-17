#!/usr/bin/env bash
# Run from the deployed release. deploy.sh already owns deploy.lock for "auto".
set -euo pipefail
cd "$(dirname "$0")"
root=/opt/jazla
if [[ $1 != auto && $1 != check ]]; then
  exec 9>"$root/deploy.lock"
  flock 9
fi
compose() { docker compose --env-file "$root/.env" "$@"; }
edge() { compose exec -T caddy "$@"; }

# Validate the resolved Compose value (including shell overrides). Never print
# Compose output or put the key in a command argument.
preflight() {
  if ! compose config --format json 2>/dev/null | python3 -c '
import json, re, sys
try:
    key = json.load(sys.stdin)["services"]["landing"]["environment"]["SESSION_ENCRYPTION_KEY"]
except (ValueError, KeyError, TypeError):
    sys.exit(1)
sys.exit(0 if isinstance(key, str) and re.fullmatch("[0-9a-fA-F]{64}", key) else 1)
'; then
    echo "Landing preflight failed. Check Compose configuration and SESSION_ENCRYPTION_KEY in /opt/jazla/.env (required, 64 hexadecimal characters). No traffic switched." >&2
    exit 1
  fi
}

# rsync may replace the bind-mounted file's inode. Send the exact validated
# bytes to the running process and persist them for the next container start.
route() {
  edge sh -c 'cat > /tmp/landing.Caddyfile' < "$1"
  edge caddy validate --adapter caddyfile --config /tmp/landing.Caddyfile
  edge caddy reload --adapter caddyfile --config /tmp/landing.Caddyfile
  cat "$1" > Caddyfile
}

fallback() {
  edge wget -qO /dev/null http://jazla-static:80/ar/ || { sleep 2; edge wget -qO /dev/null http://jazla-static:80/ar/; }
  route "$root/Caddyfile.static"
}

case "$1" in
  rollback) fallback; touch "$root/landing-rollback"; exit ;;
  check) preflight; exit ;;
  auto) preflight; if [[ -f "$root/landing-rollback" ]]; then fallback; exit; fi ;;
  promote) preflight ;;
  *) echo "Expected check, auto, promote or rollback" >&2; exit 2 ;;
esac

old=$(compose ps -q landing)
if [[ -n $old ]] && docker inspect -f '{{json .Config.ExposedPorts}}' "$old" | grep -q '"80/tcp"'; then
  if ! docker inspect jazla-static >/dev/null 2>&1; then
    docker run -d --name jazla-static --network jazla_default --restart unless-stopped \
      "$(docker inspect -f '{{.Image}}' "$old")"
  fi
elif [[ $1 == auto && ! -f "$root/landing-cutover" ]]; then
  exit 0
fi
if grep -q 'reverse_proxy landing:3000' Caddyfile; then
  cp Caddyfile "$root/Caddyfile.node"
  sed 's/reverse_proxy landing:3000/reverse_proxy jazla-static:80/' Caddyfile > "$root/Caddyfile.static"
fi
if [[ $1 == promote ]]; then compose build landing; fi
touch "$root/landing-cutover"
fallback
if ! compose up -d --no-deps --wait --wait-timeout 90 landing ||
   ! edge wget -qO /dev/null http://landing:3000/health/; then
  echo "Landing failed its health gate. Static traffic remains on jazla-static. Fix the failure and repeat promote." >&2
  exit 1
fi
route "$root/Caddyfile.node"
rm -f "$root/landing-cutover" "$root/landing-rollback"
