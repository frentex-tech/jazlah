import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CampaignSegment } from '../domain/campaign-segment.type';
import type { CampaignSegmentDto } from '../dto/campaign-segment.dto';

/** A validated segment body as the domain's union; the DTO's `ValidateIf` rules guarantee each kind's field. */
export function toCampaignSegment(dto: CampaignSegmentDto): CampaignSegment {
  switch (dto.kind) {
    case 'all':
    case 'never_ordered':
      return { kind: dto.kind };
    case 'ordered_within_days':
      if (dto.days !== undefined) return { kind: dto.kind, days: dto.days };
      break;
    case 'loyalty_tier':
      if (dto.tier !== undefined) return { kind: dto.kind, tier: dto.tier };
      break;
    case 'city':
      if (dto.city !== undefined) return { kind: dto.kind, city: dto.city };
      break;
  }
  throw new AppError(ErrorCode.INTERNAL_ERROR);
}
