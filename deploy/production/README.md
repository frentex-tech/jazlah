# Production server

One server runs the whole stack with Docker Compose (`compose.yml`): PostgreSQL + PostGIS, Redis, MinIO (S3 storage), the API, the queue worker (notifications), the dashboard, and Caddy (HTTPS, automatic certificates).

- **Server:** `/opt/jazla/src` holds the deployed commit (copied by the workflow; the repository does not allow deploy keys), `/opt/jazla/.env` holds the secrets (`env.example` lists them), `/opt/jazla/backups` the backups.
- **Deploy:** every push to `main` runs `.github/workflows/deploy-production.yml`, which copies the commit to the server with rsync and runs `deploy.sh`: build, migrate (the `migrate` service), restart.
- **Backups:** `backup.sh` from cron (`/etc/cron.d/jazla-backup`): the database every day and the media on Sundays, 14 days locally. With an rclone remote named `backup:` (e.g. Google Drive) the files are copied there too and kept for 30 days.
- **Restore the database:** `docker compose --env-file /opt/jazla/.env exec -T postgres pg_restore -U jazla -d jazla --clean < /opt/jazla/backups/db_<stamp>.dump`.
- **Logs:** `cd /opt/jazla/src/deploy/production && docker compose --env-file /opt/jazla/.env logs -f api worker`.
- **Production mode:** `DEPLOYMENT_ENV=staging` until a real SMS provider is configured; then set `DEPLOYMENT_ENV=production`, `SMS_PROVIDERS=twilio` and the Twilio keys, and redeploy.
- **Site catalog** uses server reads. Caddy keeps GET /v1/public/* for previously cached bundles and the static rollback image, stripping cookies and authorization.
- **API replicas:** `API_REPLICAS` in `/opt/jazla/.env` sets how many `api` containers run behind Caddy (1 when unset; 3 on the 4-core server), then redeploy. Realtime notifications reach a client on any replica through Redis (docs/deploy/order-realtime.md). The worker stays one container: it alone runs the scheduled jobs. Keep 1 replica while `PAYMENT_PROVIDER=fake`.

## Landing cutover from static hosting

Set `SESSION_ENCRYPTION_KEY` in the protected `/opt/jazla/.env` before release. Use 32 cryptographically random bytes encoded as 64 hex characters, identical on all replicas. Rotating it invalidates sessions. Compose supplies `SITE_ORIGIN` from `SITE_HOST`, `API_ORIGIN` from the internal API and `REDIS_URL` from the existing Redis service. Keep landing private. Caddy must receive the client connection directly and overwrites X-Jazla-IP with the peer address. Landing constructs a single X-Forwarded-For hop for the API.

For a landing-only release, stage the approved tree under `/opt/jazla/src` without running the full-stack workflow. From `/opt/jazla/src/deploy/production` run `bash landing-switch.sh promote`. The normal full release also invokes the cutover automatically on detecting the old port-80 container, before Compose replaces it. Use the manual path to avoid restarting unrelated services.

The script starts a private warm copy named `jazla-static` from the running static container’s exact image ID on `jazla_default`. It checks the Arabic page and gracefully reloads Caddy onto this copy while replacing only landing. Compose waits for the non-root Node server to pass its health check. Caddy checks /health/ over the internal network before the second graceful reload. If startup fails, static serving continues. Correct the issue and repeat promote. Check https://jazla-sa.com/health/, /ar/, /en/products/, robots.txt, sitemap.xml and the www redirect. Keep the fallback running throughout the rollback window.

**One-step rollback** from the same directory runs `bash landing-switch.sh rollback`. This verifies the warm static container and reloads its saved Caddy configuration, including the public GET routes. Node stays private. The rollback marker keeps subsequent automatic releases on static until an explicit promote. Keep the saved configurations under /opt/jazla and avoid unrelated Caddy changes during the rollback window. After the window, retire the warm copy only when static rollback is no longer required.
