import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedListingFields } from './feed-listing-fields.type';

/**
 * The rules across fields of a whole listing (feed.md §4.4, D-2), after a PATCH is merged:
 * no weight for ton and kg, `minOrderQuantity` up to `quantity`, delivery notes only with
 * delivery. VALIDATION_FAILED on the field at fault; a single field's own range is the DTO's.
 */
export function checkFeedListingFields(fields: FeedListingFields): void {
  const fault =
    (fields.unit === 'ton' || fields.unit === 'kg') &&
    fields.unitWeightKg !== null
      ? { field: 'unitWeightKg', constraints: ['onlyForBaleOrBag'] }
      : fields.minOrderQuantity !== null &&
          fields.minOrderQuantity > fields.quantity
        ? { field: 'minOrderQuantity', constraints: ['atMostQuantity'] }
        : !fields.deliveryAvailable && fields.deliveryNotes !== null
          ? { field: 'deliveryNotes', constraints: ['onlyWithDelivery'] }
          : null;
  if (fault !== null) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, { details: [fault] });
  }
}
