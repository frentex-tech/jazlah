// The Eid al-Adha season for the admin (#132 ADH-DSH-1), from docs/contracts/v11-part3/adha.md, as the generated client
// types it (#131). Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';
import { riyadhToday } from '../../lib/date.ts';
import type { BoardJson, ExportJson } from './backend.mock.ts';

export type Season = Schemas['AdhaSeasonResponseDto'];
export type SeasonBody = Schemas['ReplaceAdhaSeasonDto'];
export type CuttingStyles = Schemas['AdhaCuttingStyleListResponseDto'];
export type Methods = Schemas['AdhaDayDto']['methods'];
export const METHODS = ['delivery', 'pickup', 'both'] as const satisfies readonly Methods[];

// shortcut: board/export types inferred from the contract JSON until #131 adds them; then use Schemas[...] and regenerate.
export type Board = BoardJson;
export type BoardDay = Board['days'][number];
export type DayExport = ExportJson;

/** §1: every season route answers this (404) while the `adha` flag is off, also when it goes off mid-session. */
export const FEATURE_DISABLED = 'FEATURE_DISABLED';

/** §2.2's bounds. */
export const LIMITS = { hijriYear: [1440, 1600], cancelUntilHoursBefore: [0, 168], capacity: [1, 10_000], days: 4, slots: 12, cuts: 50 } as const;

export type DraftSlot = { start: string; end: string; capacity: string };
export type DraftDay = { date: string; methods: Methods; cookingAllowed: boolean; allowedCutIds: string[]; slots: DraftSlot[] };
/** The form: numbers as typed, the two instants as Riyadh days. */
export type Draft = { hijriYear: string; bookingOpensOn: string; earlyEndsOn: string; lastBookingDate: string; eidDate: string; cancelUntilHoursBefore: string; days: DraftDay[] };
export const EMPTY: Draft = { hijriYear: '', bookingOpensOn: '', earlyEndsOn: '', lastBookingDate: '', eidDate: '', cancelUntilHoursBefore: '48', days: [] };

export function draftOf(s: Season): Draft {
  return {
    hijriYear: String(s.hijriYear),
    bookingOpensOn: riyadhToday(new Date(s.bookingOpensAt)),
    earlyEndsOn: s.earlyBookingEndsAt ? riyadhToday(new Date(s.earlyBookingEndsAt)) : '',
    lastBookingDate: s.lastBookingDate,
    eidDate: s.eidDate,
    cancelUntilHoursBefore: String(s.cancelUntilHoursBefore),
    days: s.days.map((d) => ({ date: d.date, methods: d.methods, cookingAllowed: d.cookingAllowed, allowedCutIds: d.allowedCuts.map((c) => c.id), slots: d.slots.map((x) => ({ start: x.start, end: x.end, capacity: String(x.capacity) })) })),
  };
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** A Riyadh day as an instant: its start, or its last second (UTC+3, no daylight saving). The saved instant stays when its day did not change. */
function instant(day: string, saved: string | null | undefined, end: boolean) {
  if (saved && riyadhToday(new Date(saved)) === day) return saved;
  return end ? `${day}T20:59:59.000Z` : new Date(Date.parse(`${day}T00:00:00Z`) - 3 * 3_600_000).toISOString();
}

/**
 * The PUT body, or the fields the form can't send yet (API field path → constraint name). Only what the body needs to
 * be built is checked here (numbers, required dates, times); the API answers the rest (§2.2) on the same paths.
 */
export function bodyOf(d: Draft, saved: Season | null): { body: SeasonBody } | { errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const int = (field: string, v: string, [min, max]: readonly [number, number]) => {
    const n = /^\d+$/.test(v.trim()) ? Number(v) : NaN;
    if (!(n >= min && n <= max)) errors[field] = Number.isNaN(n) ? 'isInt' : n < min ? 'min' : 'max';
    return n;
  };
  const hijriYear = int('hijriYear', d.hijriYear, LIMITS.hijriYear);
  const cancelUntilHoursBefore = int('cancelUntilHoursBefore', d.cancelUntilHoursBefore, LIMITS.cancelUntilHoursBefore);
  for (const k of ['bookingOpensOn', 'lastBookingDate', 'eidDate'] as const) if (!d[k]) errors[k === 'bookingOpensOn' ? 'bookingOpensAt' : k] = 'required';
  const days = d.days.map((day, i) => ({
    date: day.date, methods: day.methods, cookingAllowed: day.cookingAllowed, allowedCutIds: day.allowedCutIds,
    slots: day.slots.map((s, j) => {
      for (const k of ['start', 'end'] as const) if (!HHMM.test(s[k])) errors[`days.${i}.slots.${j}.${k}`] = 'isTimeOfDay';
      return { start: s.start, end: s.end, capacity: int(`days.${i}.slots.${j}.capacity`, s.capacity, LIMITS.capacity) };
    }),
  }));
  if (Object.keys(errors).length) return { errors };
  return {
    body: {
      hijriYear, cancelUntilHoursBefore, lastBookingDate: d.lastBookingDate, eidDate: d.eidDate, days,
      bookingOpensAt: instant(d.bookingOpensOn, saved?.bookingOpensAt, false),
      earlyBookingEndsAt: d.earlyEndsOn ? instant(d.earlyEndsOn, saved?.earlyBookingEndsAt, true) : null,
    },
  };
}

const NAMED = ['beforeBookingOpens', 'afterLastBookingDate', 'afterLastDay', 'outsideEidDays', 'notPast', 'unknownCut', 'endBeforeStart', 'overlaps', 'required'];
/** The message (under `adha.season.errors`) for an API or form field error: the rule's own when it has one, else the field's. */
export function errorKey(field: string, constraint: string): string {
  const leaf = field.split('.').at(-1) ?? '';
  if (NAMED.includes(constraint)) return constraint;
  if (constraint === 'isNotRepeated') return leaf === 'allowedCutIds' ? 'repeatedCut' : 'repeatedDay';
  if (leaf === 'hijriYear' || leaf === 'cancelUntilHoursBefore' || leaf === 'capacity') return leaf;
  if (leaf === 'start' || leaf === 'end') return 'time';
  if (leaf === 'allowedCutIds') return 'cuts';
  if (leaf === 'slots' || leaf === 'days') return leaf;
  if (['bookingOpensAt', 'earlyBookingEndsAt', 'lastBookingDate', 'eidDate', 'date'].includes(leaf)) return 'date';
  return 'invalid';
}

/** §2.3's booking line for the admin: the phase, and which «closed» it is. */
export function phaseKey(s: Season, now = Date.now()): 'inactive' | 'opens' | 'early' | 'direct' | 'ended' {
  if (!s.isActive) return 'inactive';
  if (s.phase === 'early' || s.phase === 'direct') return s.phase;
  return now < Date.parse(s.bookingOpensAt) ? 'opens' : 'ended';
}
