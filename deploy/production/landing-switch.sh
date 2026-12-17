#!/usr/bin/env bash
# Run from the deployed release. deploy.sh already owns deploy.lock for "auto".
set -euo pipefail
cd "$(dirname "$0")"
root=/opt/jazla
if [[ $1 != auto ]]; then
  exec 9>"$root/deploy.lock"
  flock 9
fi
compose() { docker compose --env-file "$root/.env" "$@"; }
edge() { compose exec -T caddy "$@"; }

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
  auto) if [[ -f "$root/landing-rollback" ]]; then fallback; exit; fi ;;
  promote) ;;
  *) echo "Expected promote or rollback" >&2; exit 2 ;;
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
compose up -d --no-deps --wait --wait-timeout 90 landing
edge wget -qO /dev/null http://landing:3000/health/
route "$root/Caddyfile.node"
rm -f "$root/landing-cutover" "$root/landing-rollback"
