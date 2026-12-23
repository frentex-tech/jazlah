import { z } from 'zod';
import { OCCASION_ACTOR_TYPES } from '../domain/occasion-actor-types.constants';
import { OCCASION_FULFILMENTS } from '../domain/occasion-fulfilments.constants';
import { OCCASION_TIMELINE_KINDS } from '../domain/occasion-timeline-kinds.constants';

const localized = z.object({ ar: z.string(), en: z.string() });
const named = z.object({ id: z.string(), name: localized });

/**
 * What the occasion tables keep as JSON or free text (`occasion_requests.address_snapshot`
 * and `fulfilment`, `occasion_request_lines.snapshot`, `occasion_settings.arrival_windows`,
 * an event's `kind` and `actor_type`). Read back through these schemas (R21): a row that
 * does not match is a bug, INTERNAL_ERROR.
 */
export const OCCASION_ADDRESS_SNAPSHOT_SCHEMA = z.object({
  label: z.string(),
  city: z.string().nullable(),
  district: z.string().nullable(),
  text: z.string(),
  latitude: z.number(),
  longitude: z.number(),
});

export const OCCASION_LINE_NAMES_SCHEMA = z.object({
  name: localized,
  imageUrl: z.string().nullable(),
  size: z.object({
    id: z.string(),
    approxWeightGrams: z.number().int().positive(),
    tag: localized.nullable(),
  }),
  cutting: named.nullable(),
  exclusions: z.array(named),
  cookDish: named.nullable(),
});

export const OCCASION_ARRIVAL_WINDOWS_SCHEMA = z.array(
  z.object({ start: z.string(), end: z.string() }),
);

export const OCCASION_FULFILMENT_SCHEMA = z.enum(OCCASION_FULFILMENTS);
export const OCCASION_TIMELINE_KIND_SCHEMA = z.enum(OCCASION_TIMELINE_KINDS);
export const OCCASION_ACTOR_TYPE_SCHEMA = z.enum(OCCASION_ACTOR_TYPES);
