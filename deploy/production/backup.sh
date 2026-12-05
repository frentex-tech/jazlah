#!/usr/bin/env bash
# Database (every run) and media (Sundays) backups, kept locally for 14 days and copied
# to the rclone remote "backup:" when one is configured (rclone config, e.g. Google Drive).
# Cron: /etc/cron.d/jazla-backup.
set -euo pipefail
ROOT=/opt/jazla
DIR="$ROOT/backups"; mkdir -p "$DIR"
STAMP=$(date +%Y-%m-%d_%H%M)
cd "$ROOT/src/deploy/production"
docker compose --env-file "$ROOT/.env" exec -T postgres pg_dump -U jazla -d jazla -Fc > "$DIR/db_$STAMP.dump"
if [ "$(date +%u)" = 7 ] || [ "${1:-}" = "--with-media" ]; then
  docker run --rm -v jazla_minio-data:/data:ro -v "$DIR":/out alpine tar czf "/out/media_$STAMP.tgz" -C /data .
fi
find "$DIR" -type f -mtime +14 -delete
if command -v rclone >/dev/null && rclone listremotes | grep -q '^backup:'; then
  rclone copy "$DIR" backup:jazla-backups --max-age 48h
  rclone delete backup:jazla-backups --min-age 30d
fi
echo "backup ok: $STAMP"
