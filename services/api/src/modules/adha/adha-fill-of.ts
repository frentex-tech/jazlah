import { ADHA_ALMOST_FULL_PERCENT } from './adha-almost-full-percent.constants';
import type { AdhaFill } from './adha-fill.type';

/**
 * The board's fill of a capacity (contract §5.1): `percent` = floor(booked × 100 /
 * capacity), not capped (more can be booked than counted vendors offer, once a vendor
 * unpublishes); `full` when booked ≥ capacity, `almost_full` from 80 percent, else
 * `available`. A capacity of 0 (no vendor counted) is 0 percent, or 100 with bookings.
 */
export function adhaFillOf(booked: number, capacity: number): AdhaFill {
  const percent =
    capacity === 0
      ? booked > 0
        ? 100
        : 0
      : Math.floor((booked * 100) / capacity);
  const status =
    booked >= capacity
      ? 'full'
      : percent >= ADHA_ALMOST_FULL_PERCENT
        ? 'almost_full'
        : 'available';
  return { booked, capacity, percent, status };
}
