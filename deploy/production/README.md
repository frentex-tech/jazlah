# Production server

One server runs the whole stack with Docker Compose (`compose.yml`): PostgreSQL + PostGIS, Redis, MinIO (S3 storage), the API, the queue worker (notifications), the dashboard, and Caddy (HTTPS, automatic certificates).

- **Server:** `/opt/jazla/src` holds the deployed commit (copied by the workflow; the repository does not allow deploy keys), `/opt/jazla/.env` holds the secrets (`env.example` lists them), `/opt/jazla/backups` the backups.
- **Deploy:** every push to `main` runs `.github/workflows/deploy-production.yml`, which copies the commit to the server with rsync and runs `deploy.sh`: build, migrate (the `migrate` service), restart.
- **Backups:** `backup.sh` from cron (`/etc/cron.d/jazla-backup`): the database every day and the media on Sundays, 14 days locally. With an rclone remote named `backup:` (e.g. Google Drive) the files are copied there too and kept for 30 days.
- **Restore the database:** `docker compose --env-file /opt/jazla/.env exec -T postgres pg_restore -U jazla -d jazla --clean < /opt/jazla/backups/db_<stamp>.dump`.
- **Logs:** `cd /opt/jazla/src/deploy/production && docker compose --env-file /opt/jazla/.env logs -f api worker`.
- **Production mode:** `DEPLOYMENT_ENV=staging` until a real SMS provider is configured; then set `DEPLOYMENT_ENV=production`, `SMS_PROVIDERS=twilio` and the Twilio keys, and redeploy.
- **Site catalog:** the public site's product pages read `GET /v1/public/*` on the site's own host; Caddy forwards those reads to the API (`Caddyfile`, the site block). No CORS setting is involved. After a Caddyfile change: `docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile`, then `docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile`.
- **API replicas:** `API_REPLICAS` in `/opt/jazla/.env` sets how many `api` containers run behind Caddy (1 when unset; 3 on the 4-core server), then redeploy. Realtime notifications reach a client on any replica through Redis (docs/deploy/order-realtime.md). The worker stays one container: it alone runs the scheduled jobs. Keep 1 replica while `PAYMENT_PROVIDER=fake`.
