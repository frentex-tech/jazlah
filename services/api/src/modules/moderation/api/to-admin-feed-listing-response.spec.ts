import { REMOVED_LISTING } from './admin-post-fixtures.fake';
import { toAdminFeedListingResponse } from './to-admin-feed-listing-response';

describe('toAdminFeedListingResponse', () => {
  it('writes the contract §5.3 list item: no seller phone, no removedBy, ISO dates', () => {
    expect(
      toAdminFeedListingResponse({
        post: {
          ...REMOVED_LISTING,
          status: 'active',
          removedAt: null,
          removedReasonCode: null,
          removedNote: null,
          removedBy: null,
        },
        openReports: 1,
      }),
    ).toEqual({
      id: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21',
      type: {
        id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
        code: 'alfalfa',
        name: { ar: 'برسيم', en: 'Alfalfa' },
      },
      title: 'برسيم حجازي درجة أولى',
      description: 'برسيم نظيف محصود هذا الأسبوع، مكبوس ومحفوظ في مستودع مظلل.',
      quantity: 120,
      minOrderQuantity: 10,
      unit: 'bale',
      unitWeightKg: 20,
      priceHalalasPerUnit: 3800,
      pricePerKgHalalas: 190,
      city: 'الخرج',
      images: [
        {
          mediaId: '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51',
          url: 'https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp',
        },
      ],
      deliveryAvailable: true,
      deliveryNotes: 'داخل الخرج والرياض',
      status: 'active',
      expiresAt: '2027-01-24T09:00:00.000Z',
      seller: {
        id: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01',
        name: 'مؤسسة الواحة للأعلاف',
        city: 'الخرج',
        sellerSince: '2026-03-14T10:12:00.000Z',
        feedBanned: false,
      },
      openReports: 1,
      removedAt: null,
      removedReasonCode: null,
      removedNote: null,
      createdAt: '2026-12-25T09:00:00.000Z',
      updatedAt: '2026-12-27T07:00:00.000Z',
    });
  });
});
