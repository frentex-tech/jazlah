// Raw throughput of single hot endpoints, at 100 and 200 connections, 20 seconds each.
// Local API only (it refuses any other host: this much load would only measure the
// production rate limiter). Usage: node autocannon/run.mjs [endpoint name ...]
import autocannon from 'autocannon';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  throw new Error(`autocannon runs against the local API only, not ${BASE}`);
}
const DURATION = Number(process.env.DURATION ?? 20);
const CONNECTIONS = (process.env.CONNECTIONS ?? '100,200').split(',').map(Number);

const products = await (await fetch(`${BASE}/v1/public/products?limit=20`)).json();
const productId = products.items[0].id;
export const ENDPOINTS = {
  health: '/v1/health',
  settings: '/v1/public/settings/client',
  categories: '/v1/public/categories',
  products: '/v1/public/products?limit=20',
  product: `/v1/public/products/${productId}`,
  stories: '/v1/public/stories?limit=20',
  vendors: '/v1/public/vendors?limit=20',
  coverage: '/v1/public/coverage/check?lat=21.4005&lng=39.8605',
};

const wanted = process.argv.slice(2);
const names = wanted.length > 0 ? wanted : Object.keys(ENDPOINTS);
const date = new Date().toISOString().slice(0, 10);
const out = fileURLToPath(new URL(`../results/${date}/`, import.meta.url));
mkdirSync(out, { recursive: true });

const rows = [];
for (const name of names) {
  for (const connections of CONNECTIONS) {
    const result = await autocannon({
      url: BASE + ENDPOINTS[name],
      connections,
      duration: DURATION,
    });
    const row = {
      endpoint: name,
      path: ENDPOINTS[name],
      connections,
      requestsPerSecond: Math.round(result.requests.average),
      p50: result.latency.p50,
      p97_5: result.latency.p97_5,
      p99: result.latency.p99,
      maxMs: result.latency.max,
      errors: result.errors,
      timeouts: result.timeouts,
      non2xx: result.non2xx,
    };
    rows.push(row);
    console.log(
      `${name} @${connections}: ${row.requestsPerSecond} req/s, p50 ${row.p50} ms, ` +
        `p99 ${row.p99} ms, non-2xx ${row.non2xx}, errors ${row.errors}`,
    );
  }
}
const file = `${out}autocannon${wanted.length > 0 ? `-${wanted.join('-')}` : ''}.json`;
writeFileSync(file, JSON.stringify(rows, null, 2));
console.log(`Saved ${file}`);
