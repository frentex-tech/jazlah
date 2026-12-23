import { ApiProperty } from '@nestjs/swagger';
import { ADHA_FILL_STATUSES } from '../adha-fill-statuses.constants';
import type { AdhaFillStatus } from '../adha-fill-status.type';
import { AdhaBoardMeatTypeResponseDto } from './adha-board-meat-type-response.dto';

/** One slot of a board day: what is booked of it, by meat type. */
export class AdhaBoardSlotResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1b2c3d4-0000-4000-8000-000000000001',
    description: 'The slot (UUID).',
  })
  id!: string;

  @ApiProperty({ example: '07:00', description: 'Start, Riyadh `HH:mm`.' })
  start!: string;

  @ApiProperty({ example: '11:00', description: 'End, Riyadh `HH:mm`.' })
  end!: string;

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
    description:
      'The slot’s capacity × the vendors counted (`vendorCount`; × 1 with `vendorId`).',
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
    type: [AdhaBoardMeatTypeResponseDto],
    description:
      'The carcasses booked by the product’s meat type, most first; products without one under `meatTypeId: null`.',
  })
  byMeatType!: AdhaBoardMeatTypeResponseDto[];
}
