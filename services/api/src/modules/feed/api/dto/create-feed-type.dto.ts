import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { FeedTypeNameDto } from './feed-type-name.dto';

/** A new feed type (feed.md §4.7). */
export class CreateFeedTypeDto {
  @ApiProperty({
    example: 'wheat-straw',
    pattern: '^[a-z0-9-]{2,40}$',
    description:
      'A stable code, 2 to 40 characters of `a-z`, `0-9` and `-`; unique (FEED_TYPE_CODE_TAKEN) and never changes.',
  })
  @IsString()
  @Matches(/^[a-z0-9-]{2,40}$/)
  code!: string;

  @ApiProperty({ type: FeedTypeNameDto, description: 'The name.' })
  @IsDefined()
  @ValidateNested()
  @Type(() => FeedTypeNameDto)
  name!: FeedTypeNameDto;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 999,
    example: 6,
    description: 'The display order, 0 to 999, lowest first.',
  })
  @IsInt()
  @Min(0)
  @Max(999)
  sortOrder!: number;
}
