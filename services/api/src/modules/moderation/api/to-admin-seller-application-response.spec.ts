import { toAdminSellerApplicationResponse } from './to-admin-seller-application-response';

describe('toAdminSellerApplicationResponse', () => {
  it('writes the contract §5.2 detail after a rejection', () => {
    expect(
      toAdminSellerApplicationResponse({
        application: {
          id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
          status: 'rejected',
          applicant: {
            id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
            name: 'سلطان القحطاني',
            phone: '+966500000001',
            isFeedSeller: false,
            feedBanned: false,
          },
          businessName: 'مؤسسة الواحة للأعلاف',
          crNumber: '1010123456',
          city: 'الخرج',
          types: [
            {
              id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
              code: 'alfalfa',
              name: { ar: 'برسيم', en: 'Alfalfa' },
            },
          ],
          notes: null,
          document: null,
          createdAt: new Date('2026-12-26T08:00:00.000Z'),
          decidedAt: new Date('2026-12-26T11:00:00.000Z'),
          decidedBy: {
            id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
            name: 'عبدالرحمن',
          },
          rejectionReasonCode: 'incomplete_info',
          rejectionNote: 'صورة السجل غير واضحة',
        },
        allowedActions: [],
      }),
    ).toEqual({
      id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
      status: 'rejected',
      applicant: {
        id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
        name: 'سلطان القحطاني',
        phone: '+966500000001',
        isFeedSeller: false,
        feedBanned: false,
      },
      businessName: 'مؤسسة الواحة للأعلاف',
      crNumber: '1010123456',
      city: 'الخرج',
      types: [
        {
          id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
          code: 'alfalfa',
          name: { ar: 'برسيم', en: 'Alfalfa' },
        },
      ],
      notes: null,
      document: null,
      createdAt: '2026-12-26T08:00:00.000Z',
      decidedAt: '2026-12-26T11:00:00.000Z',
      decidedBy: {
        id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
        name: 'عبدالرحمن',
      },
      rejectionReasonCode: 'incomplete_info',
      rejectionNote: 'صورة السجل غير واضحة',
      allowedActions: [],
    });
  });
});
