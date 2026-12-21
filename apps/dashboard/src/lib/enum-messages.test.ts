// QA F-5: every value of an API enum the dashboard shows through `t(`<path>.${value}`)` has its message in both languages,
// so a value the API adds never shows as a raw key («wallet.kinds.charity_payment»). Reads the generated schema itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const schema = readFileSync(new URL('../api/schema.d.ts', import.meta.url), 'utf8');
const messages = (lang: string) => JSON.parse(readFileSync(new URL(`../../messages/${lang}.json`, import.meta.url), 'utf8'));

/** The string values of `Dto.field`, following a `components["schemas"]["X"]` alias to its union. */
function values(dto: string, field: string): string[] {
  const start = schema.indexOf(`        ${dto}: {`);
  assert.ok(start >= 0, `${dto} is not in the schema`);
  const body = schema.slice(start, schema.indexOf('\n        };', start));
  let type = new RegExp(`\\n\\s+${field}\\??: ([^;]+);`).exec(body)?.[1];
  assert.ok(type, `${dto}.${field} is not in the schema`);
  const alias = /^components\["schemas"\]\["(\w+)"\]$/.exec(type);
  if (alias) type = new RegExp(`\\n        ${alias[1]}: ([^;]+);`).exec(schema)?.[1];
  const out = [...(type ?? '').matchAll(/"([^"]+)"/g)].map((m) => m[1]!);
  assert.ok(out.length, `${dto}.${field} is not a string union`);
  return out;
}

// [DTO, field, message path] for each badge or label the screens build from an enum value.
const SHOWN: [string, string, string][] = [
  ['WalletTransactionResponseDto', 'kind', 'wallet.kinds'],
  ['PointsTransactionResponseDto', 'type', 'points.kinds'],
  ['OrderSummaryResponseDto', 'status', 'orders.statuses'],
  ['OrderRefundResponseDto', 'status', 'orderDetail.payment.refundStatus'],
  ['OrderRefundResponseDto', 'destination', 'orderDetail.payment.refund'],
  ['AdminComplaintResponseDto', 'status', 'complaints.statuses'],
  ['CampaignResponseDto', 'status', 'campaigns.statuses'],
  ['CharitySacrificeResponseDto', 'status', 'charity.statuses'],
  ['AdminCustomerResponseDto', 'status', 'customers.statuses'],
  ['CouponResponseDto', 'status', 'coupons.statuses'],
  ['CouponResponseDto', 'type', 'coupons.types'],
  ['PayoutResponseDto', 'status', 'finance.payouts.status'],
];

const missing: string[] = [];
for (const lang of ['ar', 'en']) {
  const m = messages(lang);
  for (const [dto, field, path] of SHOWN) {
    const node = path.split('.').reduce((o, k) => o?.[k], m);
    for (const v of values(dto, field)) if (typeof node?.[v] !== 'string') missing.push(`${lang}: ${path}.${v} (${dto}.${field})`);
  }
}
assert.deepEqual(missing, []);
console.log('enum messages: ok');
