import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import type { CmsLinkColumns } from './cms-link-columns.type';
import type { CmsLinkDto } from './dto/cms-link.dto';

const WITH_ID: readonly string[] = ['product', 'category', 'store'];

/**
 * The columns of a link sent by the dashboard; null opens nothing. VALIDATION_FAILED
 * (`link.id` or `link.url`, `requiredForKind` or `notAllowedForKind`) when the id or url
 * does not fit the kind. Whether the product, category or store exists is CmsLinkTargets'
 * check; one removed later shows the app's own not-found screen.
 */
export function toLinkColumns(link: CmsLinkDto | null): CmsLinkColumns {
  if (link === null) {
    return { linkKind: null, linkId: null, linkUrl: null };
  }
  const needsId = WITH_ID.includes(link.kind);
  const needsUrl = link.kind === 'url';
  const errors: FieldError[] = [];
  const check = (field: 'id' | 'url', needed: boolean): void => {
    const sent = link[field] !== undefined;
    if (sent !== needed) {
      errors.push({
        field: `link.${field}`,
        constraints: [needed ? 'requiredForKind' : 'notAllowedForKind'],
      });
    }
  };
  check('id', needsId);
  check('url', needsUrl);
  if (errors.length > 0) {
    throw new AppError(ErrorCode.VALIDATION_FAILED, { details: errors });
  }
  return {
    linkKind: link.kind,
    linkId: link.id ?? null,
    linkUrl: link.url ?? null,
  };
}
