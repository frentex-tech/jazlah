import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { ADHA_FILL_STATUSES } from '../adha-fill-statuses.constants';
import type { AdhaFillStatus } from '../adha-fill-status.type';
import { AdhaBoardSlotResponseDto } from './adha-board-slot-response.dto';
import { AdhaBoardVendorResponseDto } from './adha-board-vendor-response.dto';

/** One season day of the board. */
export class AdhaBoardDayResponseDto {
  @ApiProperty({
    example: '2027-05-16',
    description: 'The day, Riyadh `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name: «يوم العيد», then the days of Tashreeq.',
  })
  label!: LocalizedTextResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 10,
    description: 'Its day of Dhu al-Hijjah, 10 to 13.',
  })
  hijriDay!: number;

  @ApiProperty({
    type: 'integer',
    example: 60,
    description:
      'Carcasses booked in orders not cancelled (an unpaid order past its expiry left out).',
  })
  booked!: number;

  @ApiProperty({
    type: 'integer',
    example: 60,
    description: 'The sum of the slots’ capacities.',
  })
  capacity!: number;

  @ApiProperty({
    type: 'integer',
    example: 100,
    description:
      'floor(booked × 100 / capacity), not capped: bookings can pass a capacity once a vendor unpublishes its Adha products.',
  })
  percent!: number;

  @ApiProperty({
    enum: ADHA_FILL_STATUSES,
    example: 'full',
    description:
      '`full` (مكتمل) when booked ≥ capacity, `almost_full` (قارب على الامتلاء) from `thresholds.almostFullPercent`, else `available` (متاح).',
  })
  status!: AdhaFillStatus;

  @ApiProperty({
    type: [AdhaBoardSlotResponseDto],
    description: 'Its slots, by start time.',
  })
  slots!: AdhaBoardSlotResponseDto[];

  @ApiProperty({
    type: [AdhaBoardVendorResponseDto],
    description:
      'Each vendor counted, and any other with bookings that day, by name; only `vendorId`’s when sent.',
  })
  vendors!: AdhaBoardVendorResponseDto[];
}
