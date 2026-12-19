# Production server

One server runs the whole stack with Docker Compose (`compose.yml`): PostgreSQL + PostGIS, Redis, MinIO (S3 storage), the API, the queue worker (notifications), the dashboard, and Caddy (HTTPS, automatic certificates).

**Third-party images** (PostGIS, Redis, MinIO, Caddy) are pulled from our mirror, `ghcr.io/frentex-tech/mirror/*`, pinned by digest. `.github/workflows/mirror-images.yml` copies each one unchanged from the upstream named on its `image:` line, on every push to develop or main that changes `compose.yml`. To upgrade one, put the new upstream digest on its line; the mirror copies it on merge. A new mirror package starts private: an org owner sets it public once (package settings, Change visibility), because the server pulls without signing in.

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

### Preflight and traffic switching

Run from `/opt/jazla/src/deploy/production` with Python 3 and Docker Compose v2. The release workflow stages the source before invoking `deploy.sh`. The script holds the deployment lock and runs `bash landing-switch.sh check` **before building anything**. This reads the resolved landing environment through Compose, including shell overrides. Missing, empty, non-hex or wrong-length keys and unresolved Compose configurations abort with a diagnostic that names the key without printing it. No containers are replaced and Caddy is not reloaded. The current static service keeps serving. Correct the protected environment and retry.

| Mode | Behaviour |
| --- | --- |
| `auto` | Internal to `deploy.sh` after its full build. Rechecks the key. A rollback marker keeps Caddy on static. An old port-80 landing or interrupted cutover triggers the guarded switch below. Otherwise the helper returns and the normal full-stack Compose update proceeds. The static guard covers migration and retries, not routine Node-to-Node updates. |
| `promote` | Run `bash landing-switch.sh promote` for a landing-only release or retry. Locks, validates, builds landing only and runs the guarded switch even after a rollback. Requires the original static service or its retained warm copy. |
| `rollback` | Run `bash landing-switch.sh rollback` to lock, verify the warm static service, load the saved static configuration and set the rollback marker. No build, Node startup or valid session key is required. Node remains private. If the static probe fails the current route stays in place. |

The guarded switch keeps a private copy named `jazla-static` on `jazla_default` using the running static container’s exact image ID. It probes `/ar/`, validates the fallback configuration and gracefully reloads Caddy onto the copy before replacing landing. Compose waits up to 90 seconds for the image healthcheck. Caddy must then reach `http://landing:3000/health/`. Only after both checks pass does a second validated reload route traffic to Node and clear the cutover and rollback markers.

**On failed healthcheck** the switch exits nonzero, the full deploy stops before its general Compose update, and Caddy stays on the warm static service. The cutover marker is retained. Inspect landing logs, fix the failure and repeat `promote`. Keep the warm copy and saved Caddy configurations under `/opt/jazla` throughout the rollback window. Check the public health endpoint, both languages, products, robots.txt, sitemap.xml and the www redirect after promotion.

### Client address trust boundary

Only Caddy publishes ports. Keep API and landing on the trusted private Docker network. Do not expose either listener or attach untrusted workloads. Caddy replaces X-Jazla-IP with the connected peer. The BFF creates fresh headers and forwards that single validated address as X-Forwarded-For. Express trusts one hop, the immediate internal proxy. It never interprets X-Jazla-IP directly. Direct API clients still reach Caddy's API host with the existing forwarding behaviour. Numeric hop trust does not authenticate individual containers.

The image workflow uses two clients outside the backend network, the production Caddyfile with local certificate issuance, production images and isolated data stores. It checks each Redis OTP key against the actual client IP and sends invalid phone input so no OTP is delivered.
