import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { toCompactText } from '@common/dto/to-compact-text';
import { toOptionalText } from '@common/dto/to-optional-text';
import { FEED_BUY_REQUEST_FIELD_LIMITS } from '../../domain/feed-buy-request-field-limits.constants';
import type { FeedUnit } from '../../domain/feed-unit.type';
import { FEED_UNITS } from '../../domain/feed-units.constants';
import { FeedLocationDto } from './feed-location.dto';

const { quantity, unitWeightKg, budgetHalalasPerUnit, city, notes } =
  FEED_BUY_REQUEST_FIELD_LIMITS;

/** A new buy request, «اطلب علف» (feed.md §4.5). */
export class CreateFeedBuyRequestDto {
  @ApiProperty({
    format: 'uuid',
    description:
      'A visible feed type. Unknown: VALIDATION_FAILED on `typeId` (`isFeedType`); hidden: FEED_TYPE_HIDDEN.',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
  })
  @IsUUID()
  typeId!: string;

  @ApiProperty({
    minimum: quantity.min,
    maximum: quantity.max,
    description: `How many units, ${quantity.min} to ${quantity.max}.`,
    example: 5,
  })
  @IsInt()
  @Min(quantity.min)
  @Max(quantity.max)
  quantity!: number;

  @ApiProperty({
    enum: FEED_UNITS,
    enumName: 'FeedUnit',
    description: 'The unit: `bale`, `ton`, `kg` or `bag`.',
    example: 'ton',
  })
  @IsIn(FEED_UNITS)
  unit!: FeedUnit;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: unitWeightKg.min,
    maximum: unitWeightKg.max,
    description: `The weight of one bale or bag in kg, ${unitWeightKg.min} to ${unitWeightKg.max} (D-2). With \`ton\` or \`kg\`: VALIDATION_FAILED on \`unitWeightKg\` (\`onlyForBaleOrBag\`).`,
    example: null,
  })
  @IsOptional()
  @IsInt()
  @Min(unitWeightKg.min)
  @Max(unitWeightKg.max)
  unitWeightKg?: number | null;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: budgetHalalasPerUnit.min,
    maximum: budgetHalalasPerUnit.max,
    description: `The budget per unit in halalas, ${budgetHalalasPerUnit.min} to ${budgetHalalasPerUnit.max}.`,
    example: 185000,
  })
  @IsOptional()
  @IsInt()
  @Min(budgetHalalasPerUnit.min)
  @Max(budgetHalalasPerUnit.max)
  budgetHalalasPerUnit?: number | null;

  @ApiProperty({
    minLength: city.min,
    maxLength: city.max,
    description: `The city, ${city.min} to ${city.max} characters (free text, D-3).`,
    example: 'الرياض',
  })
  @Transform(toCompactText)
  @IsString()
  @Length(city.min, city.max)
  city!: string;

  @ApiPropertyOptional({
    type: FeedLocationDto,
    nullable: true,
    description:
      'Where the feed is needed, inside Saudi Arabia. Only the owner sees it exactly; others see it rounded (D-5).',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => FeedLocationDto)
  location?: FeedLocationDto | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    pattern: String.raw`^\d{4}-\d{2}-\d{2}$`,
    description:
      'The Riyadh day it is needed by, `yyyy-MM-dd`, today to today + 60 days (VALIDATION_FAILED on `neededBy`, `withinHorizon`). The request expires at its end at the latest.',
    example: '2027-01-05',
  })
  @IsOptional()
  @IsCalendarDate()
  neededBy?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: notes.max,
    description: `Notes for sellers, up to ${notes.max} characters; blank is none.`,
    example: 'برسيم حجازي نظيف، الاستلام من المزرعة',
  })
  @Transform(toOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(notes.max)
  notes?: string | null;
}
