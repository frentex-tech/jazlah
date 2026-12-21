import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';

type Flat = Record<string, string | null>;

/**
 * The audited fields of a settings change: each of `keys` read from `before` and `after`,
 * nested objects as dotted keys (`support.phone`), lists joined with `, `; only the
 * fields whose text differs.
 */
export function changedSettingsFields(
  keys: readonly string[],
  before: Readonly<Record<string, unknown>>,
  after: Readonly<Record<string, unknown>>,
): { before: AuditSnapshot; after: AuditSnapshot } {
  const was: Flat = {};
  const now: Flat = {};
  for (const key of keys) {
    flatten(key, before[key], was);
    flatten(key, after[key], now);
  }
  const changed = Object.keys({ ...was, ...now }).filter(
    (key) => was[key] !== now[key],
  );
  return {
    before: Object.fromEntries(changed.map((key) => [key, was[key] ?? null])),
    after: Object.fromEntries(changed.map((key) => [key, now[key] ?? null])),
  };
}

function flatten(key: string, value: unknown, into: Flat): void {
  if (value === null || value === undefined) {
    into[key] = null;
  } else if (Array.isArray(value)) {
    into[key] = value.map((item) => text(item)).join(', ');
  } else if (typeof value === 'object') {
    for (const [inner, innerValue] of Object.entries(value)) {
      flatten(`${key}.${inner}`, innerValue, into);
    }
  } else {
    into[key] = text(value);
  }
}

function text(value: unknown): string {
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).map(text).join(' ');
  }
  return String(value);
}
