import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryFeedDocumentFiles } from '../domain/fakes/in-memory-feed-document-files.fake';
import { InMemoryFeedSellerApplications } from '../domain/fakes/in-memory-feed-seller-applications.fake';
import { InMemoryFeedSellers } from '../domain/fakes/in-memory-feed-sellers.fake';
import {
  InMemoryFeedTypes,
  feedTypeFixture,
} from '../domain/fakes/in-memory-feed-types.fake';
import type { NewFeedSellerApplication } from '../domain/new-feed-seller-application.type';
import { ApplyAsFeedSellerUseCase } from './apply-as-feed-seller.use-case';

const USER = 'user-1';
const ALFALFA = feedTypeFixture();
const HIDDEN = feedTypeFixture({
  id: '00000000-0000-4000-8000-0000000f0002',
  code: 'old',
  isHidden: true,
});
const DOC = '00000000-0000-4000-8000-0000000d0001';

const INPUT: NewFeedSellerApplication = {
  userId: USER,
  businessName: 'مؤسسة الواحة للأعلاف',
  crNumber: '1010123456',
  city: 'الخرج',
  typeIds: [ALFALFA.id],
  documentMediaId: DOC,
  notes: null,
};

function setup() {
  const banned = new Set<string>();
  const eligibility = {
    assertNotBanned: (userId: string) =>
      banned.has(userId)
        ? Promise.reject(new AppError(ErrorCode.FORBIDDEN))
        : Promise.resolve(),
  };
  const sellers = new InMemoryFeedSellers();
  const types = new InMemoryFeedTypes([ALFALFA, HIDDEN]);
  const applications = new InMemoryFeedSellerApplications(
    new Map([[ALFALFA.id, ALFALFA]]),
  );
  const files = new InMemoryFeedDocumentFiles([
    { id: DOC, ownerId: USER, purpose: 'feed.seller-document', isReady: true },
  ]);
  const useCase = new ApplyAsFeedSellerUseCase(
    eligibility,
    sellers,
    applications,
    types,
    files,
    { run: <T>(work: () => Promise<T>) => work() },
  );
  return { banned, sellers, applications, files, useCase };
}

async function errorOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
  return null;
}

describe('ApplyAsFeedSellerUseCase', () => {
  it('creates a pending application with its types', async () => {
    const { useCase, applications } = setup();
    const { application, created } = await useCase.execute(INPUT);
    expect(created).toBe(true);
    expect(application).toMatchObject({
      status: 'pending',
      businessName: INPUT.businessName,
      types: [{ id: ALFALFA.id, code: 'alfalfa' }],
      documentMediaId: DOC,
    });
    expect(applications.rows).toHaveLength(1);
  });

  it('answers the pending one and writes nothing on a repeat', async () => {
    const { useCase, applications } = setup();
    const first = await useCase.execute(INPUT);
    const second = await useCase.execute({ ...INPUT, city: 'حائل' });
    expect(second).toEqual({ application: first.application, created: false });
    expect(applications.rows).toHaveLength(1);
  });

  it('takes a new application after a rejection', async () => {
    const { useCase, applications } = setup();
    await useCase.execute(INPUT);
    applications.rows = applications.rows.map((row) => ({
      ...row,
      status: 'rejected' as const,
    }));
    expect((await useCase.execute(INPUT)).created).toBe(true);
    expect(applications.rows).toHaveLength(2);
  });

  it('runs the ban check first, writing nothing when it refuses (K-11)', async () => {
    const { useCase, banned, applications } = setup();
    banned.add(USER);
    // Until #150 adds FEED_BANNED, the stand-in refusal shows the check's error passes through.
    expect(await errorOf(useCase.execute(INPUT))).toEqual([
      ErrorCode.FORBIDDEN,
      undefined,
    ]);
    expect(applications.rows).toEqual([]);
  });

  it('refuses an approved seller', async () => {
    const { useCase, sellers } = setup();
    sellers.sellers.add(USER);
    expect(await errorOf(useCase.execute(INPUT))).toEqual([
      ErrorCode.FEED_ALREADY_SELLER,
      undefined,
    ]);
  });

  it('refuses a hidden type with its id, and an unknown one as invalid', async () => {
    const { useCase } = setup();
    expect(
      await errorOf(
        useCase.execute({ ...INPUT, typeIds: [ALFALFA.id, HIDDEN.id] }),
      ),
    ).toEqual([ErrorCode.FEED_TYPE_HIDDEN, { typeId: HIDDEN.id }]);
    expect(
      await errorOf(
        useCase.execute({
          ...INPUT,
          typeIds: ['00000000-0000-4000-8000-0000000f0099'],
        }),
      ),
    ).toEqual([
      ErrorCode.VALIDATION_FAILED,
      [{ field: 'typeIds', constraints: ['isFeedType'] }],
    ]);
  });

  it.each([
    ['missing', null],
    ['another user’s', { ownerId: 'user-2' }],
    ['another purpose', { purpose: 'vendor.document' }],
  ])('refuses a %s document as not found', async (_, change) => {
    const { useCase, files } = setup();
    files.files =
      change === null
        ? []
        : files.files.map((file) => ({ ...file, ...change }));
    expect(await errorOf(useCase.execute(INPUT))).toEqual([
      ErrorCode.MEDIA_NOT_FOUND,
      { mediaId: DOC },
    ]);
  });

  it('refuses a document not confirmed yet', async () => {
    const { useCase, files } = setup();
    files.files = files.files.map((file) => ({ ...file, isReady: false }));
    expect(await errorOf(useCase.execute(INPUT))).toEqual([
      ErrorCode.MEDIA_NOT_READY,
      { mediaId: DOC },
    ]);
  });

  it('needs no document', async () => {
    const { useCase } = setup();
    const { application } = await useCase.execute({
      ...INPUT,
      documentMediaId: null,
    });
    expect(application.documentMediaId).toBeNull();
  });

  it('answers the pending one another request created in between', async () => {
    const { useCase, applications } = setup();
    const raced = await applications.createPending(INPUT);
    // The first read sees no pending one; the insert then finds it.
    const latestOf = applications.latestOf.bind(applications);
    let reads = 0;
    applications.latestOf = (userId) =>
      reads++ === 0 ? Promise.resolve(null) : latestOf(userId);
    expect(await useCase.execute(INPUT)).toEqual({
      application: raced,
      created: false,
    });
  });
});
