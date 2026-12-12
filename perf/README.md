# Load and performance tests

How many users the Jazlah API serves at once, and what blocks it. Three tools: **k6** (user
journeys), **autocannon** (raw throughput of one endpoint) and **Clinic.js** (what blocks inside
Node). The results are in `results/<date>/`; the report for people is [`report.html`](report.html).

## Set up once

```sh
cd perf && npm install            # autocannon and clinic
brew install k6                   # or put the k6 binary in perf/.bin/k6
```

## The local, production-like API

Heavy tests run only here. `local-env.mjs` writes `services/api/.env` (git-ignored): production
mode, the fake payment provider, SMS to the log, rate limits raised to 1,000,000 and 300 review
accounts with a random fixed code. **Never commit that file.**

```sh
node perf/local-env.mjs                                   # once; --force replaces an existing .env
cd services/api
pnpm build                                                # then start the infra as in "Options" below
pnpm db:deploy
NODE_ENV=development DEPLOYMENT_ENV=development pnpm db:seed   # the seed refuses staging and production
node dist/main                                            # the API, port 3000
PORT=3001 QUEUE_WORKERS_ENABLED=true node dist/main       # the worker, as production runs it (k6 only)
```

## Run each tool (one at a time: together they have restarted the laptop)

| Tool | Command (from `perf/`) | Needs | Output in `results/<date>/` |
|---|---|---|---|
| k6, full journeys, 50 → 300 users, 7 min | `npm run k6:local` | API and worker running | `k6-local.json` |
| autocannon, 100 and 200 connections | `npm run autocannon` | API running | `autocannon.json` |
| Clinic | `npm run clinic -- doctor` (or `flame`, `bubbleprof`) | port 3000 **free**: Clinic starts the API itself | `clinic-<tool>.html` |
| k6 on production, under the rate limit | `node run-k6.mjs prod-light` | nothing | `k6-prod-light.json` |
| k6 on production, 50 users | `npm run k6:prod` | nothing | `k6-prod.json` |

## Rules for production (`https://api.jazla-sa.com`)

- Read-only: the script has no write scenario outside `MODE=local`, and autocannon refuses any host
  but localhost.
- At most 5 minutes a run. The rate limit there is 300 requests a minute per address, so the
  50-user run is mostly `429`: that is the limiter working, and k6 counts it apart
  (`rate_limited_429`), not as a failure.
- Do not raise the server's limits for a test without the owner's decision.

## The journeys (`k6/journeys.js`)

| Share | Journey | Requests |
|---|---|---|
| 70% | Browse | client settings, categories, stories, vendors, a product list, three products, a coverage check in Makkah |
| 25% | Shopper (local) | cart, add an item, payment methods, delivery days |
| 5% | Orders (local) | add an item, delivery days, set fulfilment, place a cash-on-delivery order, read it |

Each virtual user waits 1 to 3 seconds between screens, as a person does, and each shopper has
their own account and cart. Thresholds: p95 under 500 ms and under 1% failed requests, overall
and for each load level and endpoint.

## Options and the report

- `SCALE=10 npm run k6:local`: every stage ten times shorter, a 40-second check that the journeys work.
- `LEVELS=60:125,60:150,60:175 SUMMARY_NAME=local-steps npm run k6:local`: other load levels
  (`seconds:users`), saved as `k6-local-steps.json`. Used to find the breaking point.
- `node build-report.mjs`: rebuilds `report.html` from the newest `results/<date>/`, so no number in
  the report is typed by hand. It needs `k6-local.json`, `k6-local-steps.json`, both production
  summaries, `autocannon.json` and `sql-statements-per-request.json`.
- The local stack in these results ran as its own compose project, apart from the development
  database: `JAZLA_DB_PORT=5444 JAZLA_REDIS_PORT=6390 JAZLA_MINIO_PORT=9012 JAZLA_MINIO_CONSOLE_PORT=9013 docker compose -p jazla-perf up -d --wait`
  (the ports `local-env.mjs` writes).
- `clinic.mjs` calls the Clinic tools as libraries: the `clinic` command of 13.0.0 exits without
  profiling on Node 24. The flame and bubbleprof reports (18 MB and 30 MB) are git-ignored.

## Several API processes (as `API_REPLICAS` in production)

Start one API per port (`PORT=3000`, `PORT=3010`, `PORT=3020`, each `node dist/main`) and the
worker, put Caddy in front as production does (the command is in `Caddyfile.local`), then
`BASE_URL=http://localhost:8080 SUMMARY_NAME=local-3-processes npm run k6:local`. For a fair
"before", run the same through Caddy with one upstream. `results/2026-12-12/k6-local-1-process.json`
and `k6-local-3-processes.json` are that pair (#438).
