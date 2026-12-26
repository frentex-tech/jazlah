import { ApiPropertyOptional } from '@nestjs/swagger';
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
  ValidateIf,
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

/**
 * Changes to an open buy request (feed.md §4.5), the POST's rules: a field left out stays;
 * null clears an optional field and is VALIDATION_FAILED on a required one. A unit
 * changed to `ton` or `kg` drops the stored weight.
 */
export class UpdateFeedBuyRequestDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'A new visible feed type (FEED_TYPE_HIDDEN for a hidden one).',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsUUID()
  typeId?: string;

  @ApiPropertyOptional({
    minimum: quantity.min,
    maximum: quantity.max,
    description: `How many units, ${quantity.min} to ${quantity.max}.`,
    example: 8,
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsInt()
  @Min(quantity.min)
  @Max(quantity.max)
  quantity?: number;

  @ApiPropertyOptional({
    enum: FEED_UNITS,
    enumName: 'FeedUnit',
    description: 'The unit: `bale`, `ton`, `kg` or `bag`.',
    example: 'ton',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsIn(FEED_UNITS)
  unit?: FeedUnit;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: unitWeightKg.min,
    maximum: unitWeightKg.max,
    description: `The weight of one bale or bag in kg, ${unitWeightKg.min} to ${unitWeightKg.max}; null removes it.`,
    example: 20,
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
    description: `The budget per unit in halalas, ${budgetHalalasPerUnit.min} to ${budgetHalalasPerUnit.max}; null removes it.`,
    example: 185000,
  })
  @IsOptional()
  @IsInt()
  @Min(budgetHalalasPerUnit.min)
  @Max(budgetHalalasPerUnit.max)
  budgetHalalasPerUnit?: number | null;

  @ApiPropertyOptional({
    minLength: city.min,
    maxLength: city.max,
    description: `The city, ${city.min} to ${city.max} characters.`,
    example: 'الرياض',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @Transform(toCompactText)
  @IsString()
  @Length(city.min, city.max)
  city?: string;

  @ApiPropertyOptional({
    type: FeedLocationDto,
    nullable: true,
    description:
      'Where the feed is needed, inside Saudi Arabia; null removes it.',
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
      'A new Riyadh day, today to today + 60 days (`withinHorizon`); null removes it. `expiresAt` is recomputed from it and the original `createdAt`.',
    example: '2027-01-08',
  })
  @IsOptional()
  @IsCalendarDate()
  neededBy?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: notes.max,
    description: `Notes for sellers, up to ${notes.max} characters; null or blank removes them.`,
    example: 'الاستلام من المزرعة',
  })
  @Transform(toOptionalText)
  @IsOptional()
  @IsString()
  @MaxLength(notes.max)
  notes?: string | null;
}
