import type { SeedCoverageZone } from './seed-coverage-zone.type';

/**
 * Demo coverage zones, each a rectangle around a city centre (the repo's own demo convention: not
 * approved service boundaries — the client's operating areas are still an open ask, see the issue).
 * The business targets Makkah and Taif, so they come first and the map opens in Makkah.
 * `riyadh-central-north` stays seeded until the client confirms switching Riyadh off on staging
 * (an admin toggle, not a seed change); existing rows keep whatever an admin left them as
 * (ON CONFLICT DO NOTHING).
 */
export const SEED_COVERAGE_ZONES: readonly SeedCoverageZone[] = [
  {
    key: 'makkah-central',
    nameAr: 'وسط مكة المكرمة',
    nameEn: 'Central Makkah',
    city: 'مكة المكرمة',
    polygon: {
      type: 'Polygon',
      coordinates: [
        [
          [39.75, 21.35],
          [39.9, 21.35],
          [39.9, 21.5],
          [39.75, 21.5],
          [39.75, 21.35],
        ],
      ],
    },
    isActive: true,
    color: '#8C3A2E',
  },
  {
    key: 'taif-central',
    nameAr: 'وسط الطائف',
    nameEn: 'Central Taif',
    city: 'الطائف',
    polygon: {
      type: 'Polygon',
      coordinates: [
        [
          [40.35, 21.2],
          [40.5, 21.2],
          [40.5, 21.32],
          [40.35, 21.32],
          [40.35, 21.2],
        ],
      ],
    },
    isActive: true,
    color: '#4E6B4F',
  },
  // The demo zone of the seeded (Riyadh) customer addresses: every one is inside except Al Narjis
  // (24.8652 N), so the apps can show both a covered and an uncovered address.
  {
    key: 'riyadh-central-north',
    nameAr: 'وسط وشمال الرياض',
    nameEn: 'Central and North Riyadh',
    city: 'الرياض',
    polygon: {
      type: 'Polygon',
      coordinates: [
        [
          [46.55, 24.6],
          [46.85, 24.6],
          [46.85, 24.85],
          [46.55, 24.85],
          [46.55, 24.6],
        ],
      ],
    },
    isActive: true,
    color: '#6A1A20',
  },
];
