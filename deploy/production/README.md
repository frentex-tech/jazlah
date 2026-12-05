# Production server

One server runs the whole stack with Docker Compose (`compose.yml`): PostgreSQL + PostGIS, Redis, MinIO (S3 storage), the API, the queue worker (notifications), the dashboard, and Caddy (HTTPS, automatic certificates).

- **Server:** `/opt/jazla/src` holds the deployed commit (copied by the workflow; the repository does not allow deploy keys), `/opt/jazla/.env` holds the secrets (`env.example` lists them), `/opt/jazla/backups` the backups.
- **Deploy:** every push to `main` runs `.github/workflows/deploy-production.yml`, which copies the commit to the server with rsync and runs `deploy.sh`: build, migrate (the `migrate` service), restart.
- **Backups:** `backup.sh` from cron (`/etc/cron.d/jazla-backup`): the database every day and the media on Sundays, 14 days locally. With an rclone remote named `backup:` (e.g. Google Drive) the files are copied there too and kept for 30 days.
- **Restore the database:** `docker compose --env-file /opt/jazla/.env exec -T postgres pg_restore -U jazla -d jazla --clean < /opt/jazla/backups/db_<stamp>.dump`.
- **Logs:** `cd /opt/jazla/src/deploy/production && docker compose --env-file /opt/jazla/.env logs -f api worker`.
- **Production mode:** `DEPLOYMENT_ENV=staging` until a real SMS provider is configured; then set `DEPLOYMENT_ENV=production`, `SMS_PROVIDERS=twilio` and the Twilio keys, and redeploy.
- Realtime supports one API replica (docs/deploy/order-realtime.md): do not scale `api`.
