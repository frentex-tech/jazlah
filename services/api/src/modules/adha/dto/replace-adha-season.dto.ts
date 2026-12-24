import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { IsInstant } from '@common/decorators/is-instant.decorator';
import { DeferFieldErrors } from '@common/pipes/defer-field-errors.decorator';
import { AdhaDayDto } from './adha-day.dto';

/** The whole Eid al-Adha season, replacing what is saved (`isActive` is not here: activate or deactivate). */
@DeferFieldErrors()
export class ReplaceAdhaSeasonDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1440,
    maximum: 1600,
    example: 1448,
    description: 'The Hijri year of this Eid.',
  })
  @IsInt()
  @Min(1440)
  @Max(1600)
  hijriYear!: number;

  @ApiProperty({
    type: Date,
    example: '2027-04-25T21:00:00.000Z',
    description:
      'When booking opens, UTC; not after the end of `lastBookingDate` in Riyadh (`afterLastBookingDate`).',
  })
  @IsInstant()
  bookingOpensAt!: string;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2027-05-05T20:59:59.000Z',
    description:
      'When early booking ends, UTC, from `bookingOpensAt` (`beforeBookingOpens`) to the end of `lastBookingDate` in Riyadh (`afterLastBookingDate`); null: no early phase.',
  })
  @ValidateIf((_dto, value) => value !== null)
  @IsInstant()
  earlyBookingEndsAt!: string | null;

  @ApiProperty({
    example: '2027-05-15',
    description:
      'The last day booking is open, Riyadh calendar `yyyy-MM-dd`; not after the last season day (`afterLastDay`).',
  })
  @IsCalendarDate()
  lastBookingDate!: string;

  @ApiProperty({
    example: '2027-05-16',
    description: 'Eid day (10 Dhu al-Hijjah), Riyadh calendar `yyyy-MM-dd`.',
  })
  @IsCalendarDate()
  eidDate!: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 168,
    default: 48,
    example: 48,
    description:
      'Hours before its slot starts until which a customer may cancel an Adha order; left out: 48 (the PUT replaces the whole season).',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(168)
  cancelUntilHoursBefore?: number;

  @ApiProperty({
    type: [AdhaDayDto],
    description:
      'The season days, 0 to 4 (empty only while the season is inactive: ADHA_SEASON_EMPTIED). A day or slot left out is removed; one with a live booking cannot be (ADHA_SLOT_HAS_BOOKINGS).',
  })
  @IsDefined()
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => AdhaDayDto)
  days!: AdhaDayDto[];
}
