# Clinic.js summary, 2026-12-12

Local API (`node dist/main`, production mode, one process, Node 24.18, Apple M-series laptop) under
autocannon: 100 connections, 15 seconds each on products, product, categories, stories, coverage.
The full reports are `clinic-doctor.html` (in git), `clinic-flame.html` and `clinic-bubbleprof.html`
(18 MB and 30 MB, git-ignored: rebuild them with `node clinic.mjs flame|bubbleprof`).

## doctor

| Measure | Median | p95 | Max |
|---|---|---|---|
| Event-loop utilisation | 94% | 96% | 96% |
| Event-loop delay | 2.7 ms | 67 ms | 138 ms |
| Heap used | 309 MB | 438 MB | 473 MB |
| RSS | 485 MB | 530 MB | 555 MB |

Doctor's flags: event-loop delay, heap used, handles. Garbage collection: 194 scavenges, 3.65 s in
total over the 70-second run, and 5 full collections, 0.17 s.

## flame: where the CPU goes (30,185 samples, nearest JavaScript frame)

| Share | Where |
|---|---|
| 19.8% | `@prisma/client` runtime (builds each query, maps each result) |
| 13.8% | `node:internal/stream_base_commons` (socket writes to PostgreSQL, Redis and the client) |
| 10.3% | `pg`, `pg-protocol`, `pg-pool`, `@prisma/adapter-pg` (parsing PostgreSQL rows) |
| 5.3% | `express` and `router` |
| 5.2% | the application's own code (`dist/`) |
| 3.1% | `ioredis` |
| 10.0% | no JavaScript frame (garbage collection, idle, native threads) |

Inclusive, in the application's code:

| Share | Function |
|---|---|
| 7.6% | `RedisThrottlerStorage.increment` — `src/infra/rate-limit/redis-throttler-storage.ts:56` (twice per request) |
| 4.4% | `PreRoutingRateLimiter.handle` — `src/infra/rate-limit/pre-routing-rate-limiter.ts:45` |
| 1.2% | `MediaService.getPublicUrls` — `src/modules/media/media.service.ts` |

No single slow synchronous function: no application function holds more than 1% of the CPU by itself.
The process is busy with many small database round trips.

## bubbleprof

Run with 10 connections for 5 seconds on products and product (it records every asynchronous
operation: under it the API serves 14 and 8 requests a second). Open the HTML report to see the
chains; the number of database round trips per request is in `sql-statements-per-request.json`.
