import { toFeedBanResponse } from './to-feed-ban-response';

describe('toFeedBanResponse', () => {
  it('writes the contract §5.5 ban state, banned and not', () => {
    const user = {
      id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
      name: 'مؤسسة السهل للأعلاف',
      phone: '+966500000001',
      isFeedSeller: true,
    };
    expect(
      toFeedBanResponse({
        ...user,
        feedBanned: true,
        feedBannedAt: new Date('2026-11-11T07:10:00.000Z'),
        feedBanReason: 'احتيال متكرر',
        bannedBy: {
          id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
          name: 'عبدالرحمن',
        },
        reportId: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
      }),
    ).toEqual({
      ...user,
      feedBanned: true,
      feedBannedAt: '2026-11-11T07:10:00.000Z',
      feedBanReason: 'احتيال متكرر',
      bannedBy: {
        id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
        name: 'عبدالرحمن',
      },
      reportId: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
    });
    expect(
      toFeedBanResponse({
        ...user,
        feedBanned: false,
        feedBannedAt: null,
        feedBanReason: null,
        bannedBy: null,
        reportId: null,
      }),
    ).toEqual({
      ...user,
      feedBanned: false,
      feedBannedAt: null,
      feedBanReason: null,
      bannedBy: null,
      reportId: null,
    });
  });
});
