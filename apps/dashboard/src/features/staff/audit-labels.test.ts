import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from './audit-labels.ts';

// Every action and entity type the API writes to the audit log has a label in both languages (QA: raw keys showed).
const modules = fileURLToPath(new URL('../../../../../services/api/src/modules/', import.meta.url));
const sources = (readdirSync(modules, { recursive: true }) as string[])
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts') && !f.includes('fakes'))
  .map((f) => [f, readFileSync(join(modules, f), 'utf8')] as const);
const written = new Set<string>();
const entities = new Set<string>();
for (const [file, text] of sources) {
  // Field labels have dotted keys too (cutoffs.carcass.time), but they are fields, not actions.
  const constants = /audit[^/]*\.constants\.ts$/.test(file) && !file.endsWith('audit-field-labels.constants.ts');
  for (const m of text.matchAll(constants ? /'([a-z_-]+(?:\.[a-z_-]+)+)'/g : /action: '([a-z_-]+(?:\.[a-z_-]+)+)'/g)) written.add(m[1]!);
  for (const m of text.matchAll(/entity: '([a-z_-]+)'/g)) entities.add(m[1]!);
}
// The seed writes its own audit actions (QA U-5: seed.coverage-zone.seeded showed raw).
const seed = fileURLToPath(new URL('../../../../../services/api/prisma/seed/', import.meta.url));
for (const f of readdirSync(seed, { recursive: true }) as string[]) {
  if (!f.endsWith('.ts') || f.endsWith('.spec.ts')) continue;
  for (const m of readFileSync(join(seed, f), 'utf8').matchAll(/_ACTION = '([a-z_-]+(?:\.[a-z_-]+)+)'/g)) written.add(m[1]!);
}
assert.ok(written.has('seed.coverage-zone.seeded'), 'the seed sources were read');
assert.ok(written.has('customers.customer.blocked') && entities.has('operations_settings'), 'the API sources were read');
assert.deepEqual([...written].filter((a) => !(AUDIT_ACTIONS as readonly string[]).includes(a)), [], 'actions without a label');
assert.deepEqual([...entities].filter((e) => !(AUDIT_ENTITIES as readonly string[]).includes(e)), [], 'entity types without a label');

const at = (tree: unknown, path: string) => path.split('.').reduce<unknown>((node, k) => (node as Record<string, unknown> | undefined)?.[k], tree);
for (const locale of ['ar', 'en']) {
  const audit = (JSON.parse(readFileSync(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8')) as { audit: unknown }).audit;
  for (const a of AUDIT_ACTIONS) assert.equal(typeof at(audit, `actions.${a}`), 'string', `${locale}: actions.${a}`);
  for (const e of AUDIT_ENTITIES) assert.equal(typeof at(audit, `entities.${e}`), 'string', `${locale}: entities.${e}`);
}
console.log('audit labels: ok');
