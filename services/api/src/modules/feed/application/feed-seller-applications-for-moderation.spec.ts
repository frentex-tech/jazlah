import { FixedFeedPeople } from '../domain/fakes/fixed-feed-people.fake';
import { FixedFeedSignedDocuments } from '../domain/fakes/fixed-feed-signed-documents.fake';
import { InMemoryFeedSellerApplicationDesk } from '../domain/fakes/in-memory-feed-seller-application-desk.fake';
import { InMemoryFeedSellers } from '../domain/fakes/in-memory-feed-sellers.fake';
import type { FeedSellerApplicationRecord } from '../domain/feed-seller-application-record.type';
import { FeedSellerApplicationsForModeration } from './feed-seller-applications-for-moderation';

const NOW = new Date('2026-12-26T09:00:00.000Z');
const SIGNED_UNTIL = new Date('2026-12-26T09:05:00.000Z');
const DOCUMENT = '00000000-0000-4000-8000-0000000d0001';

const PENDING: FeedSellerApplicationRecord = {
  id: 'app-1',
  userId: 'user-1',
  businessName: 'مؤسسة الواحة للأعلاف',
  crNumber: '1010123456',
  city: 'الخرج',
  types: [],
  documentMediaId: DOCUMENT,
  notes: null,
  status: 'pending',
  rejectionReasonCode: null,
  rejectionNote: null,
  createdAt: NOW,
  decidedAt: null,
  decidedBy: null,
};

function setUp() {
  const desk = new InMemoryFeedSellerApplicationDesk([
    PENDING,
    { ...PENDING, id: 'app-2', userId: 'user-2', documentMediaId: null },
  ]);
  const people = new FixedFeedPeople(
    new Map([['user-1', { name: 'سلطان القحطاني', phone: '+966500000001' }]]),
    new Map([['admin-1', 'عبدالرحمن']]),
    ['user-1'],
  );
  const documents = new FixedFeedSignedDocuments(SIGNED_UNTIL);
  const applications = new FeedSellerApplicationsForModeration(
    desk,
    people,
    new InMemoryFeedSellers(new Set(['user-2'])),
    documents,
  );
  return { applications, desk, people, documents };
}

describe('FeedSellerApplicationsForModeration', () => {
  it('answers the applicant, the signed document and no decider while pending', async () => {
    await expect(setUp().applications.find('app-1')).resolves.toEqual({
      id: 'app-1',
      status: 'pending',
      applicant: {
        id: 'user-1',
        name: 'سلطان القحطاني',
        phone: '+966500000001',
        isFeedSeller: false,
      },
      businessName: PENDING.businessName,
      crNumber: PENDING.crNumber,
      city: PENDING.city,
      types: [],
      notes: null,
      document: {
        url: `https://storage.test/${DOCUMENT}?signed`,
        expiresAt: SIGNED_UNTIL,
        contentType: 'image/jpeg',
      },
      createdAt: NOW,
      decidedAt: null,
      decidedBy: null,
      rejectionReasonCode: null,
      rejectionNote: null,
    });
  });

  it('signs the document anew on every read, and none without one', async () => {
    const { applications, documents } = setUp();

    await applications.find('app-1');
    await applications.find('app-1');
    const without = await applications.find('app-2');

    expect(documents.signed).toEqual([DOCUMENT, DOCUMENT]);
    expect(without).toMatchObject({
      document: null,
      applicant: { name: null, phone: null, isFeedSeller: true },
    });
  });

  it('answers null for an unknown application', async () => {
    const { applications } = setUp();

    await expect(applications.find('nope')).resolves.toBeNull();
    await expect(applications.lockForWrite('nope')).resolves.toBeNull();
  });

  it('passes q through the people search (name or mobile)', async () => {
    const { applications, desk, people } = setUp();

    const page = await applications.list(
      { q: '0500' },
      { cursor: null, limit: 20 },
    );

    expect(people.searches).toEqual(['0500']);
    expect(desk.qUserIds).toEqual([['user-1']]);
    expect(page.items).toHaveLength(2);
  });

  it('locks for a decision with the applicant name', async () => {
    const { applications, desk } = setUp();

    await expect(applications.lockForWrite('app-1')).resolves.toEqual({
      id: 'app-1',
      userId: 'user-1',
      status: 'pending',
      applicantName: 'سلطان القحطاني',
    });
    expect(desk.locks).toEqual(['app-1']);
  });

  it('approves: the decider is named and the applicant becomes a seller', async () => {
    const { applications, desk } = setUp();

    await applications.approve('app-1', { actorId: 'admin-1', at: NOW });

    expect(desk.sellers).toEqual(new Set(['user-1']));
    await expect(applications.find('app-1')).resolves.toMatchObject({
      status: 'approved',
      decidedAt: NOW,
      decidedBy: { id: 'admin-1', name: 'عبدالرحمن' },
    });
  });

  it('rejects with the reason and note', async () => {
    const { applications, desk } = setUp();

    await applications.reject('app-1', {
      reasonCode: 'incomplete_info',
      note: 'صورة السجل غير واضحة',
      actorId: 'admin-1',
      at: NOW,
    });

    expect(desk.sellers.size).toBe(0);
    await expect(applications.find('app-1')).resolves.toMatchObject({
      status: 'rejected',
      rejectionReasonCode: 'incomplete_info',
      rejectionNote: 'صورة السجل غير واضحة',
      decidedBy: { id: 'admin-1', name: 'عبدالرحمن' },
    });
  });

  it('counts per status, a status with none as 0', async () => {
    const { applications } = setUp();

    await applications.approve('app-2', { actorId: 'admin-1', at: NOW });

    await expect(applications.counts()).resolves.toEqual({
      pending: 1,
      approved: 1,
      rejected: 0,
    });
  });
});
