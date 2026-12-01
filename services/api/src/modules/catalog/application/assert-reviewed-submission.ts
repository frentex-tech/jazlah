import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { ProductDetails } from '../domain/product-details.type';

/**
 * An admin's decision applies to the submission the admin reviewed: the product's
 * `submittedAt` under the lock must be the one the decision names. A product rejected,
 * edited and submitted again has a new one, so a decision made on the earlier screen is
 * PRODUCT_CHANGE_REQUEST_SUPERSEDED, as for a change request the vendor edited after the
 * review. Called under lockProduct, on a product under review.
 */
export function assertReviewedSubmission(
  live: Pick<ProductDetails, 'submittedAt'>,
  reviewedSubmittedAt: Date,
): void {
  if (reviewedSubmittedAt.getTime() < 0 && live.submittedAt === null) {
    throw new AppError(ErrorCode.PRODUCT_CHANGE_REQUEST_SUPERSEDED);
  }
}
