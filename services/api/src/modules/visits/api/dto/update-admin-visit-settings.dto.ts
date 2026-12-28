import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDefined, IsInt, Max, Min, ValidateNested } from 'class-validator';
import { VisitWeekSlotsDto } from './visit-week-slots.dto';

/** The whole set of visit settings; every field is required (a replace, §5.4, §8). */
export class UpdateAdminVisitSettingsDto {
  @ApiProperty({
    type: VisitWeekSlotsDto,
    description:
      'The default slots per weekday (`visits.defaultSlots`); each list follows the slot rules (at most 8, 15-minute steps, in order, no overlap, capacity 1 to 500), or VALIDATION_FAILED on `defaultSlots.<weekday>`.',
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => VisitWeekSlotsDto)
  defaultSlots!: VisitWeekSlotsDto;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 50,
    example: 10,
    description: 'Most visitors in one booking, 1 to 50.',
  })
  @IsInt()
  @Min(1)
  @Max(50)
  maxVisitorsPerBooking!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 90,
    example: 30,
    description: 'How many days ahead customers can book, 1 to 90.',
  })
  @IsInt()
  @Min(1)
  @Max(90)
  bookingHorizonDays!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 1440,
    example: 60,
    description:
      'A slot starting sooner than this many minutes is not shown or bookable, 0 to 1440.',
  })
  @IsInt()
  @Min(0)
  @Max(1440)
  minLeadMinutes!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 168,
    example: 48,
    description:
      'Hours a reserved animal’s deposit can be paid in (reserved animals, #167), 1 to 168.',
  })
  @IsInt()
  @Min(1)
  @Max(168)
  depositPayHours!: number;
}
