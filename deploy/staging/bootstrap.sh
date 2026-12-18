#!/usr/bin/env bash
# Prepares a fresh Ubuntu 24.04 VPS as the staging server, once, as root:
#   curl -fsSL https://raw.githubusercontent.com/frentex-tech/jazlah/develop/deploy/staging/bootstrap.sh \
#     | bash -s -- <api host> <dashboard host> <media host> '<deploy public key>'
# Installs Docker and Compose, turns on automatic security updates and the firewall (SSH, 80,
# 443), creates the `deploy` user the workflow signs in as, and writes /opt/jazla-staging/.env
# from env.example with the hosts and fresh random secrets. Safe to run again: an existing .env
# is kept. It starts nothing: the first push to develop (or a manual run of
# .github/workflows/deploy-staging.yml) deploys. Runbook: deploy/staging/README.md.
set -euo pipefail

if [ "$#" -ne 4 ]; then
  echo "usage: bootstrap.sh <api host> <dashboard host> <media host> '<deploy public key>'" >&2
  exit 64
fi
API_HOST=$1 DASHBOARD_HOST=$2 MEDIA_HOST=$3 DEPLOY_KEY=$4
ROOT=/opt/jazla-staging
TEMPLATE=https://raw.githubusercontent.com/frentex-tech/jazlah/${JAZLA_REF:-develop}/deploy/staging/env.example

[ "$(id -u)" -eq 0 ] || { echo "run as root" >&2; exit 1; }
. /etc/os-release
[ "$ID" = ubuntu ] || { echo "expected Ubuntu, found $ID" >&2; exit 1; }
for host in "$API_HOST" "$DASHBOARD_HOST" "$MEDIA_HOST"; do
  [[ "$host" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]] || { echo "not a host name: $host" >&2; exit 64; }
done
[[ "$DEPLOY_KEY" =~ ^ssh-(ed25519|rsa)\  ]] || { echo "expected an ssh-ed25519 public key" >&2; exit 64; }

echo "== packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq docker.io docker-compose-v2 ufw unattended-upgrades rsync openssl curl
systemctl enable --now docker
# The staging compose file uses !reset and !override (Compose 2.24 or later).
version=$(docker compose version --short)
[ "$(printf '%s\n2.24.0\n' "${version#v}" | sort -V | head -1)" = 2.24.0 ] \
  || { echo "Docker Compose $version is older than 2.24" >&2; exit 1; }

echo "== automatic security updates"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
CONF

echo "== firewall"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo "== deploy user"
id deploy >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
usermod -aG docker deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
touch /home/deploy/.ssh/authorized_keys
grep -qxF "$DEPLOY_KEY" /home/deploy/.ssh/authorized_keys || printf '%s\n' "$DEPLOY_KEY" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys && chmod 600 /home/deploy/.ssh/authorized_keys

echo "== $ROOT"
install -d -m 750 -o deploy -g deploy "$ROOT" "$ROOT/src"
if [ -e "$ROOT/.env" ]; then
  echo "$ROOT/.env exists: kept"
else
  env_file=$(mktemp)
  curl -fsSL "$TEMPLATE" -o "$env_file"
  # Hosts from the arguments; every __generated__ value gets its own random secret.
  sed -i \
    -e "s|api-staging.example.com|$API_HOST|g" \
    -e "s|dashboard-staging.example.com|$DASHBOARD_HOST|g" \
    -e "s|media-staging.example.com|$MEDIA_HOST|g" \
    "$env_file"
  while grep -q '=__generated__$' "$env_file"; do
    key=$(grep -m1 '=__generated__$' "$env_file" | cut -d= -f1)
    case "$key" in
      VENDORS_IBAN_KEY) value=$(openssl rand -base64 32) ;;   # an AES-256 key
      *) value=$(openssl rand -hex 32) ;;
    esac
    sed -i "s|^$key=__generated__$|$key=$value|" "$env_file"
  done
  install -m 600 -o deploy -g deploy "$env_file" "$ROOT/.env"
  rm -f "$env_file"
  echo "wrote $ROOT/.env"
fi

echo "done. Next: the GitHub secrets in deploy/staging/README.md, then run the staging deploy."
