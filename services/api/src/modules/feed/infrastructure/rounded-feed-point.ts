import { Prisma } from '@infra/database/generated/prisma/client';

/**
 * A feed row's point as everyone but its owner sees it (D-5): latitude and longitude
 * rounded to 2 decimals, for `ST_Distance`, so `distanceKm` cannot locate the row more
 * closely than its rounded `location` does. `floor(x * 100 + 0.5) / 100` in double
 * precision is the API mappers' `Math.round(x * 100) / 100` exactly (PostgreSQL's
 * `round` rounds ties another way). `alias` is the query's table alias, never input.
 * Null when the row has no location.
 */
export function roundedFeedPoint(alias: 'l' | 'r'): Prisma.Sql {
  const table = Prisma.raw(`"${alias}"`);
  return Prisma.sql`ST_SetSRID(ST_MakePoint(
    floor(${table}."longitude" * 100 + 0.5) / 100,
    floor(${table}."latitude" * 100 + 0.5) / 100), 4326)::geography`;
}
