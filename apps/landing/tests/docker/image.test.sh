#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
prod=../../../../deploy/production
tmp=$(mktemp -d)
export PROOF_CADDYFILE="$tmp/Caddyfile"
export POSTGRES_PASSWORD SESSION_ENCRYPTION_KEY TRUST_PROXY_HOPS
POSTGRES_PASSWORD=$(openssl rand -hex 24)
SESSION_ENCRYPTION_KEY=$(openssl rand -hex 32)
# Read the actual production hop count. Neither private listener may be published.
TRUST_PROXY_HOPS=$(docker compose --env-file "$prod/env.example" -f "$prod/compose.yml" config --format json |
  jq -er '.services | select(.api.ports == null and .landing.ports == null) | .api.environment.TRUST_PROXY_HOPS')
[[ $TRUST_PROXY_HOPS == 1 ]]
# Only change certificate issuance. Use the real site blocks and header directives.
printf '{\n local_certs\n}\n' > "$PROOF_CADDYFILE"
cat "$prod/Caddyfile" >> "$PROOF_CADDYFILE"
dc() { docker compose -f compose.yml "$@"; }
cleanup() {
  if [[ $1 != 0 ]]; then dc ps -a; dc logs --tail=30 api migrate landing caddy; fi
  dc down -v
}
trap 'cleanup $?' EXIT
dc build landing migrate
dc up -d --wait --wait-timeout 180
id=$(dc ps -q landing)
[[ $(docker inspect -f '{{.State.Health.Status}}' "$id") == healthy ]]
[[ $(dc exec -T landing id -u) -gt 0 ]]
echo 'Landing image is healthy and runs as a non-root user'

site=https://shop.test
request() {
  local client=$1 path=$2 expected=$3
  shift 3
  dc exec -T "$client" curl --silent --show-error --insecure --max-time 12 \
    --connect-to shop.test:443:caddy:443 -D /tmp/headers -o /tmp/body \
    -w '%{http_code}' "$@" "$site$path" > "$tmp/status"
  local status
  status=$(cat "$tmp/status")
  [[ $status == "$expected" ]] || { echo "$client $path expected $expected, got $status" >&2; exit 1; }
}
for path in /ar/ /en/ /ar/products/; do
  request first "$path" 200 --retry 4 --retry-all-errors
  dc exec -T first cat /tmp/body > "$tmp/html"
  grep -q "<html lang=\"${path:1:2}\"" "$tmp/html"
  echo "200 $path"
done

bootstrap() {
  request "$1" /bff/session/ 200
  dc exec -T "$1" cat /tmp/headers > "$tmp/headers"
  python3 - "$tmp/headers" <<'PY'
from http.cookies import SimpleCookie
from pathlib import Path
import re, sys
headers = Path(sys.argv[1]).read_text().splitlines()
cookies = [h.split(':', 1)[1].strip() for h in headers if h.lower().startswith('set-cookie:')]
assert len(cookies) == 1
cookie = SimpleCookie(cookies[0])['__Host-jazla_sid']
assert re.fullmatch(r'[\w-]{43}', cookie.value)
assert cookie['secure'] and cookie['httponly'] and cookie['samesite'].lower() == 'lax'
assert cookie['path'] == '/' and not cookie['domain']
assert any(h.lower().startswith('cache-control:') and 'no-store' in h.lower() for h in headers)
PY
  cookie=$(sed -nE 's/^set-cookie: ([^;]+);.*/\1/ip' "$tmp/headers")
  csrf=$(dc exec -T "$1" cat /tmp/body | jq -er '.csrf | select(length == 43)')
  echo "$1 200 /bff/session/ with valid __Host- attributes"
}
# Invalid input passes through the address guard and fails validation before
# phone throttling or OTP delivery. Vary every forged address on every request.
otp() {
  local forged="192.0.2.$3"
  request "$1" /bff/auth/otp/request/ "$2" -H "Origin: $site" \
    -H "Cookie: $cookie" -H "X-CSRF-Token: $csrf" \
    -H "X-Jazla-IP: $forged" -H "X-Real-IP: $forged" \
    -H "Forwarded: for=$forged" -H "X-Forwarded-For: $forged, 192.0.2.222" \
    -H 'Content-Type: application/json' --data '{"phone":"invalid"}'
}
counter() {
  local ip hash hits
  ip=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$(dc ps -q "$1")")
  [[ -n $ip ]]
  hash=$(printf %s "default:route:otp-request:$ip" | sha256sum | cut -d' ' -f1)
  hits=$(dc exec -T redis redis-cli --raw GET "proof:rate-limit:{$hash}:hits")
  [[ $hits == "$2" ]] || { echo "Expected $2 OTP hits for $1, found ${hits:-none}" >&2; exit 1; }
  echo "$1 Redis otp-request counter matches actual Docker client IP ($hits hits)"
}
bootstrap first
for n in {1..30}; do otp first 400 "$n"; done
otp first 429 31
dc exec -T first cat /tmp/headers | grep -Ei '^retry-after: [1-9][0-9]*'
dc exec -T first cat /tmp/body | jq -e '.code == "RATE_LIMITED"'
counter first 31
bootstrap second
otp second 400 31
counter second 1
echo 'First client blocked on 31 despite changing forged headers. Second client independent with identical headers.'
