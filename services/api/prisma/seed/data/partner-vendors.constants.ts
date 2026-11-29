import type { SeedPartnerVendor } from './seed-partner-vendor.type';

/**
 * The seeded partner vendors, each from its approved application: three active, one
 * suspended (its products stay out of the public lists).
 */
export const SEED_PARTNER_VENDORS: readonly SeedPartnerVendor[] = [
  {
    key: 'nokhba',
    application: 'nokhba',
    commissionBasisPoints: 1250,
    contactPhone: '0112345678',
    contactEmail: 'contact@nokhba.example.com',
    suspensionReason: null,
  },
  {
    key: 'wadi',
    application: 'wadi',
    commissionBasisPoints: 1000,
    contactPhone: '0500000101',
    contactEmail: 'info@wadi.example.com',
    suspensionReason: null,
  },
  {
    key: 'najd',
    application: 'najd',
    commissionBasisPoints: 1500,
    contactPhone: '0500000102',
    contactEmail: 'orders@najd.example.com',
    suspensionReason: null,
  },
  {
    key: 'souq',
    application: 'souq',
    commissionBasisPoints: 1200,
    contactPhone: '0500000103',
    contactEmail: 'souq@example.com',
    suspensionReason:
      'تأخر متكرر في التوصيل حسب بلاغات العملاء. موقوف لحين مراجعة المالك.',
  },
];
