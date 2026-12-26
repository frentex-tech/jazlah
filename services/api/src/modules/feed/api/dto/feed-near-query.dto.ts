import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, ValidateBy } from 'class-validator';
import { parseFeedNear } from '../parse-feed-near';

/** `near=lat,lng` (feed.md §4.1): where the caller is, for `distanceKm` and the `nearest` sort. */
export class FeedNearQueryDto {
  @ApiPropertyOptional({
    example: '24.7136,46.6753',
    description:
      "The caller's point as `lat,lng` in degrees, inside Saudi Arabia (lat 16–33, lng 34–56): adds `distanceKm`. VALIDATION_FAILED (`isFeedNear`) otherwise.",
  })
  @IsOptional()
  @ValidateBy({
    name: 'isFeedNear',
    validator: {
      validate: (value: unknown) => parseFeedNear(value) !== null,
      defaultMessage: () => 'near must be lat,lng inside Saudi Arabia',
    },
  })
  near?: string;
}
