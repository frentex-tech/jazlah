import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { FeedSellerApplication } from '../domain/feed-seller-application.type';
import { FEED_SELLER_DOCUMENT_PURPOSE } from '../domain/feed-seller-document-purpose.constants';
import type { NewFeedSellerApplication } from '../domain/new-feed-seller-application.type';
import {
  FEED_DOCUMENT_FILES,
  type FeedDocumentFiles,
} from '../domain/ports/feed-document-files.port';
import {
  FEED_SELLER_APPLICATIONS,
  type FeedSellerApplicationsRepository,
} from '../domain/ports/feed-seller-applications.repository.port';
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';
import {
  FEED_TYPES,
  type FeedTypesRepository,
} from '../domain/ports/feed-types.repository.port';
import { FeedEligibility } from './feed-eligibility';
import type { FeedSellerApplicationResult } from './feed-seller-application-result.type';

/**
 * A customer applies to sell feed (feed.md §2.1, §4.3), after the ban check (K-11). While one application is
 * `pending` the same POST answers it and writes nothing (`created: false`), also when two
 * requests race (the partial unique index decides). Refuses an approved seller
 * (FEED_ALREADY_SELLER), an unknown type (VALIDATION_FAILED `isFeedType` on `typeIds`), a
 * hidden one (FEED_TYPE_HIDDEN, `details.typeId`), and a document that is not the
 * caller's ready `feed.seller-document` (MEDIA_NOT_FOUND / MEDIA_NOT_READY, `details.mediaId`).
 */
@Injectable()
export class ApplyAsFeedSellerUseCase {
  constructor(
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<FeedEligibility, 'assertNotBanned'>,
    @Inject(FEED_SELLERS)
    private readonly sellers: Pick<FeedSellers, 'isSeller'>,
    @Inject(FEED_SELLER_APPLICATIONS)
    private readonly applications: FeedSellerApplicationsRepository,
    @Inject(FEED_TYPES)
    private readonly types: Pick<FeedTypesRepository, 'findByIds'>,
    @Inject(FEED_DOCUMENT_FILES)
    private readonly files: FeedDocumentFiles,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  async execute(
    input: NewFeedSellerApplication,
  ): Promise<FeedSellerApplicationResult> {
    await this.eligibility.assertNotBanned(input.userId);
    if (await this.sellers.isSeller(input.userId))
      throw new AppError(ErrorCode.FEED_ALREADY_SELLER);
    const pending = await this.pendingOf(input.userId);
    if (pending !== null) return { application: pending, created: false };
    await this.assertVisibleTypes(input.typeIds);
    if (input.documentMediaId !== null)
      await this.assertOwnReadyDocument(input.userId, input.documentMediaId);
    const created = await this.transactions.run(() =>
      this.applications.createPending(input),
    );
    if (created !== null) return { application: created, created: true };
    // Another request added the pending one between the read and the insert.
    const raced = await this.pendingOf(input.userId);
    if (raced === null) throw new AppError(ErrorCode.TRANSACTION_CONFLICT);
    return { application: raced, created: false };
  }

  private async pendingOf(
    userId: string,
  ): Promise<FeedSellerApplication | null> {
    const latest = await this.applications.latestOf(userId);
    return latest?.status === 'pending' ? latest : null;
  }

  private async assertVisibleTypes(typeIds: readonly string[]): Promise<void> {
    const found = new Map(
      (await this.types.findByIds(typeIds)).map((type) => [type.id, type]),
    );
    for (const typeId of typeIds) {
      const type = found.get(typeId);
      if (type === undefined)
        throw new AppError(ErrorCode.VALIDATION_FAILED, {
          details: [{ field: 'typeIds', constraints: ['isFeedType'] }],
        });
      if (type.isHidden)
        throw new AppError(ErrorCode.FEED_TYPE_HIDDEN, { details: { typeId } });
    }
  }

  private async assertOwnReadyDocument(
    userId: string,
    mediaId: string,
  ): Promise<void> {
    const file = await this.files.find(mediaId);
    if (
      file === null ||
      file.ownerId !== userId ||
      file.purpose !== FEED_SELLER_DOCUMENT_PURPOSE
    )
      throw new AppError(ErrorCode.MEDIA_NOT_FOUND, { details: { mediaId } });
    if (!file.isReady)
      throw new AppError(ErrorCode.MEDIA_NOT_READY, { details: { mediaId } });
  }
}
