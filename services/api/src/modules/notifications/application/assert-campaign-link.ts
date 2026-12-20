import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CampaignLink } from '../domain/campaign-link.type';
import type { CampaignLinks } from '../domain/ports/campaign-links.port';

/** A link a campaign may carry: something a customer can open. Otherwise VALIDATION_FAILED on `link.id` (`notFound`), as stories. */
export async function assertCampaignLink(
  link: CampaignLink | null | undefined,
  links: CampaignLinks,
): Promise<void> {
  if (link == null || (await links.exists(link))) return;
  throw new AppError(ErrorCode.VALIDATION_FAILED, {
    details: [{ field: 'link.id', constraints: ['notFound'] }],
  });
}
