// Jazlah user journeys. Run through `node run-k6.mjs local|prod|prod-light` (see README.md).
//
//   MODE=local       70% browse, 25% shopper, 5% orders (COD), ramped 50 -> 100 -> 200 -> 300 VUs.
//   MODE=prod        browse only (read-only), ramped to 50 VUs for 4 minutes: the server's rate
//                    limit (300 requests/min per address) answers most of it with 429.
//   MODE=prod-light  browse only, 4 requests/second for 4 minutes: stays under the rate limit,
//                    so it measures real latency from this network.
//
// Production never gets a write: the shopper and orders scenarios exist only when MODE=local.
import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const MODE = __ENV.MODE || 'local';
const BASE = (__ENV.BASE_URL || 'http://localhost:3000') + '/v1';
// phone:code pairs from the local .env (run-k6.mjs passes them; never printed).
const ACCOUNTS = (__ENV.REVIEW_ACCOUNTS || '').split(',').filter(Boolean);
// A point in central Makkah, inside the seeded coverage zone.
const MAKKAH = { latitude: 21.4005, longitude: 39.8605 };

// [seconds, VUs]: 10 s ramp to the level, then hold. The level is the `stage` tag.
// SCALE=10 shortens every stage tenfold: a 40-second check that the journeys work.
const SCALE = Number(__ENV.SCALE || 1);
// LEVELS=60:125,60:150,60:175 replaces the levels, to look closer at the breaking point.
const LEVELS = (__ENV.LEVELS || '60:50,120:100,120:200,60:300')
  .split(',')
  .map((level) => level.split(':').map(Number))
  .map(([seconds, vus]) => [seconds / SCALE, vus]);
const RAMP = 10 / SCALE;
const rateLimited = new Counter('rate_limited_429');
const businessRefusals = new Counter('business_refusals');

function ramp(share) {
  const stages = [];
  for (const [seconds, vus] of LEVELS) {
    stages.push({ duration: `${RAMP}s`, target: Math.round(vus * share) });
    stages.push({ duration: `${seconds - RAMP}s`, target: Math.round(vus * share) });
  }
  stages.push({ duration: `${60 / SCALE}s`, target: 0 });
  return { executor: 'ramping-vus', startVUs: 0, stages, gracefulRampDown: '10s' };
}

const ENDPOINTS = [
  'settings', 'categories', 'products', 'product', 'stories', 'vendors', 'coverage',
  'cart', 'cart_add', 'payment_methods', 'days', 'fulfilment', 'order_create', 'order_read',
];
const perTag = {};
if (MODE === 'local') {
  // A threshold on a tag is what makes k6 report that tag's numbers in the summary.
  for (const [, vus] of LEVELS) {
    perTag[`http_req_duration{stage:${vus}}`] = ['p(95)<500'];
    perTag[`http_req_failed{stage:${vus}}`] = ['rate<0.01'];
    perTag[`http_reqs{stage:${vus}}`] = ['count>=0'];
  }
}
for (const name of ENDPOINTS) {
  perTag[`http_req_duration{name:${name}}`] = ['p(95)<500'];
  if (MODE !== 'local') continue;
  for (const [, vus] of LEVELS) {
    perTag[`http_req_duration{name:${name},stage:${vus}}`] = ['p(95)<500'];
  }
}

const SCENARIOS = {
  local: {
    browse: { ...ramp(0.7), exec: 'browse' },
    shopper: { ...ramp(0.25), exec: 'shopper' },
    orders: { ...ramp(0.05), exec: 'orders' },
  },
  prod: {
    browse: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 25 },
        { duration: '90s', target: 50 },
        { duration: '90s', target: 50 },
        { duration: '30s', target: 0 },
      ],
      exec: 'browse',
    },
  },
  'prod-light': {
    browse: {
      executor: 'constant-arrival-rate',
      rate: 4,
      timeUnit: '1s',
      duration: '4m',
      preAllocatedVUs: 20,
      exec: 'onePage',
    },
  },
};

export const options = {
  scenarios: SCENARIOS[MODE],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    ...perTag,
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};
// On production a 429 is the rate limiter doing its job, not a failed request.
if (MODE !== 'local') {
  http.setResponseCallback(http.expectedStatuses({ min: 200, max: 399 }, 429));
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

function tagStage(data) {
  if (MODE !== 'local') return;
  const elapsed = (Date.now() - data.startedAt) / 1000;
  let end = 0;
  let stage = 'down';
  for (const [seconds, vus] of LEVELS) {
    end += seconds;
    if (elapsed < end) {
      stage = String(vus);
      break;
    }
  }
  exec.vu.metrics.tags.stage = stage;
}

function get(name, path, token) {
  const res = http.get(`${BASE}${path}`, {
    tags: { name },
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status === 429) rateLimited.add(1);
  check(res, { [`${name} ok`]: (r) => r.status === 200 || r.status === 429 });
  return res;
}

function send(method, name, path, token, body, extraHeaders = {}) {
  const res = http.request(method, `${BASE}${path}`, JSON.stringify(body), {
    tags: { name },
    headers: { ...JSON_HEADERS, Authorization: `Bearer ${token}`, ...extraHeaders },
  });
  check(res, { [`${name} ok`]: (r) => r.status >= 200 && r.status < 300 });
  return res;
}

const think = () => sleep(1 + Math.random() * 2);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function setup() {
  const list = http.get(`${BASE}/public/products?limit=50`);
  if (list.status !== 200) throw new Error(`products list answered ${list.status}`);
  const ids = list.json('items').map((item) => item.id);
  const data = { startedAt: 0, productIds: ids, products: [], sessions: [] };
  if (MODE !== 'local') return { ...data, startedAt: Date.now() };

  for (const id of ids) {
    const product = http.get(`${BASE}/public/products/${id}`).json();
    const pairs = product.incompatiblePairs || [];
    // Deliverable products whose first options go together: a line the cart accepts.
    if (!product.isAvailable || product.fulfilment === 'pickup' || pairs.length > 0) continue;
    const size = (product.sizes || []).find((entry) => entry.isAvailable);
    if (!size) continue;
    data.products.push({
      productId: id,
      sizeId: size.id,
      cuttingStyleId: product.cuttings[0]?.cuttingStyleId,
      packaging: product.packagings[0]?.packaging,
    });
  }
  // One account per virtual user: every shopper has their own cart, as real users do.
  for (const pair of ACCOUNTS) {
    const [phone, code] = pair.split(':');
    const identity = { phone, audience: 'customer' };
    http.post(`${BASE}/public/auth/otp/request`, JSON.stringify(identity), { headers: JSON_HEADERS });
    const verified = http.post(
      `${BASE}/public/auth/otp/verify`,
      JSON.stringify({ ...identity, code, devicePlatform: 'ios', deviceName: 'k6' }),
      { headers: JSON_HEADERS },
    );
    const token = verified.json('accessToken');
    if (!token) throw new Error(`sign-in failed with status ${verified.status}`);
    const headers = { ...JSON_HEADERS, Authorization: `Bearer ${token}` };
    http.patch(`${BASE}/customer/profile`, JSON.stringify({ fullName: 'عميل اختبار الضغط' }), { headers });
    let addressId = (http.get(`${BASE}/customer/addresses`, { headers }).json('items') || [])[0]?.id;
    if (!addressId) {
      addressId = http
        .post(`${BASE}/customer/addresses`, JSON.stringify({ label: 'البيت', location: MAKKAH, city: 'مكة المكرمة' }), { headers })
        .json('id');
    }
    data.sessions.push({ token, addressId });
  }
  if (data.sessions.length < 300) throw new Error(`need 300 review accounts, got ${data.sessions.length}`);
  return { ...data, startedAt: Date.now() };
}

/** Browse (70%): home, categories, a product list, three products, stories, coverage. */
export function browse(data) {
  tagStage(data);
  get('settings', '/public/settings/client');
  const categories = get('categories', '/public/categories');
  get('stories', '/public/stories?limit=20');
  get('vendors', '/public/vendors?limit=20');
  think();
  const category = categories.status === 200 ? pick(categories.json('items')) : null;
  get('products', `/public/products?limit=20${category ? `&categoryId=${category.id}` : ''}`);
  think();
  for (let i = 0; i < 3; i += 1) {
    get('product', `/public/products/${pick(data.productIds)}`);
    think();
  }
  get('coverage', `/public/coverage/check?lat=${MAKKAH.latitude}&lng=${MAKKAH.longitude}`);
  think();
}

/** One random read per iteration, for the fixed-rate production run. */
export function onePage(data) {
  const pages = [
    () => get('settings', '/public/settings/client'),
    () => get('categories', '/public/categories'),
    () => get('stories', '/public/stories?limit=20'),
    () => get('vendors', '/public/vendors?limit=20'),
    () => get('products', '/public/products?limit=20'),
    () => get('product', `/public/products/${pick(data.productIds)}`),
    () => get('coverage', `/public/coverage/check?lat=${MAKKAH.latitude}&lng=${MAKKAH.longitude}`),
  ];
  pick(pages)();
}

function addToCart(data, session) {
  return send('POST', 'cart_add', '/customer/cart/items', session.token, {
    ...pick(data.products),
    quantity: 1,
    // The cart holds one vendor: replacing keeps it valid and its size constant.
    replaceCart: true,
  });
}

/** Shopper (25%): reads the cart, adds an item, reads checkout options and delivery days. */
export function shopper(data) {
  tagStage(data);
  const session = data.sessions[exec.vu.idInTest - 1];
  get('cart', '/customer/cart', session.token);
  think();
  addToCart(data, session);
  think();
  get('payment_methods', '/customer/checkout/payment-methods', session.token);
  get('days', '/customer/checkout/days?method=delivery', session.token);
  think();
}

/** Orders (5%): a cash-on-delivery order from the server cart, then reads it. */
export function orders(data) {
  tagStage(data);
  const session = data.sessions[exec.vu.idInTest - 1];
  addToCart(data, session);
  const days = get('days', '/customer/checkout/days?method=delivery', session.token);
  const day = (days.json('items') || []).find((item) => item.isAvailable);
  think();
  if (!day) {
    businessRefusals.add(1);
    return;
  }
  send('PATCH', 'fulfilment', '/customer/cart/fulfilment', session.token, {
    method: 'delivery',
    addressId: session.addressId,
    date: day.date,
  });
  think();
  const placed = send(
    'POST',
    'order_create',
    '/customer/orders',
    session.token,
    { paymentMethod: 'cod' },
    { 'Idempotency-Key': uuid() },
  );
  const orderId = placed.status < 300 ? placed.json('order.id') : null;
  if (!orderId) {
    businessRefusals.add(1);
    return;
  }
  think();
  get('order_read', `/customer/orders/${orderId}`, session.token);
  think();
}

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  );
}

export function handleSummary(summary) {
  // Metrics only: the setup data (access tokens) never reaches the file.
  const out = { mode: MODE, baseUrl: BASE, levels: LEVELS, metrics: summary.metrics, state: summary.state };
  const duration = summary.metrics.http_req_duration?.values || {};
  const failed = summary.metrics.http_req_failed?.values || {};
  const line =
    `\n${MODE}: ${summary.metrics.http_reqs?.values.count} requests, ` +
    `p95 ${Math.round(duration['p(95)'])} ms, p99 ${Math.round(duration['p(99)'])} ms, ` +
    `failed ${((failed.rate || 0) * 100).toFixed(2)}%, ` +
    `429s ${summary.metrics.rate_limited_429?.values.count || 0}\n`;
  return { stdout: line, [__ENV.SUMMARY || 'k6-summary.json']: JSON.stringify(out, null, 2) };
}
