import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { FeedTypeNameDto } from './feed-type-name.dto';

/** Changes to a feed type (feed.md §4.7); a field left out keeps its value. The code never changes. */
export class UpdateFeedTypeDto {
  @ApiPropertyOptional({ type: FeedTypeNameDto, description: 'The new name.' })
  @IsOptional()
  @ValidateNested()
  @Type(() => FeedTypeNameDto)
  name?: FeedTypeNameDto;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 999,
    example: 6,
    description: 'The display order, 0 to 999.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999)
  sortOrder?: number;

  @ApiPropertyOptional({
    example: true,
    description:
      '`true` hides the type from new listings, requests and applications; its old ones stay readable.',
  })
  @IsOptional()
  @IsBoolean()
  isHidden?: boolean;
}
