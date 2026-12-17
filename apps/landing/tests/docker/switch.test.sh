#!/usr/bin/env bash
# Run release scripts in a disposable tree. Only real Compose config is allowed.
set -euo pipefail
cd "$(dirname "$0")"
prod=$(realpath ../../../../deploy/production)
root=$(mktemp -d)
base="$root/src/deploy/production"
mkdir -p "$base" "$root/bin"
cp "$prod"/{Caddyfile,compose.yml} "$base/"
for file in landing-switch.sh deploy.sh; do
  sed "s|/opt/jazla|$root|g" "$prod/$file" > "$base/$file"
  bash -n "$base/$file"
done
export REAL_DOCKER TRACE="$root/trace"
REAL_DOCKER=$(command -v docker)
cat > "$root/bin/docker" <<'SH'
#!/usr/bin/env bash
set -eu
case "$*" in
  "compose --env-file "*" config --format json") exec "$REAL_DOCKER" "$@" ;;
esac
echo "$*" >> "$TRACE"
case "$*" in
  *' ps -q landing') echo old ;;
  'inspect -f '*) echo '{"80/tcp":{}}' ;;
  *'cat > /tmp/landing.Caddyfile') cat >/dev/null ;;
  *' up -d --no-deps --wait '*) exit 1 ;;
esac
SH
chmod +x "$root/bin/docker"
export PATH="$root/bin:$PATH"
unset SESSION_ENCRYPTION_KEY
cd "$base"
for value in missing empty short nonhex; do
  grep -v '^SESSION_ENCRYPTION_KEY=' "$prod/env.example" > "$root/.env"
  case $value in
    empty) echo 'SESSION_ENCRYPTION_KEY=' >> "$root/.env" ;;
    short) echo "SESSION_ENCRYPTION_KEY=$(openssl rand -hex 31)" >> "$root/.env" ;;
    nonhex) echo "SESSION_ENCRYPTION_KEY=z$(openssl rand -hex 31)z" >> "$root/.env" ;;
  esac
  for action in 'deploy.sh' 'landing-switch.sh auto' 'landing-switch.sh promote'; do
    if bash $action > "$root/out" 2>&1; then exit 1; fi
    grep -q 'SESSION_ENCRYPTION_KEY' "$root/out"
    [[ ! -e $TRACE && ! -e $root/landing-cutover ]]
  done
done
echo 'Missing, empty, short and non-hex keys rejected before build, container changes or traffic switch'
echo "SESSION_ENCRYPTION_KEY=$(openssl rand -hex 32)" >> "$root/.env"
if bash landing-switch.sh auto > "$root/out" 2>&1; then exit 1; fi
grep -q 'failed its health gate' "$root/out"
[[ $(grep -c 'caddy reload' "$TRACE") == 1 && -f $root/landing-cutover ]]
grep -q 'reverse_proxy jazla-static:80' Caddyfile
echo 'Simulated unhealthy Node kept Caddy on the warm static image'
SESSION_ENCRYPTION_KEY='' bash landing-switch.sh rollback
[[ -f $root/landing-rollback ]]
echo 'Rollback works with no session key'
