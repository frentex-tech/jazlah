import { ApiProperty } from '@nestjs/swagger';
import { ADHA_FILL_STATUSES } from '../adha-fill-statuses.constants';
import type { AdhaFillStatus } from '../adha-fill-status.type';

/** One vendor's bookings on a board day. */
export class AdhaBoardVendorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
    description: 'The vendor (UUID).',
  })
  vendorId!: string;

  @ApiProperty({
    example: 'ملحمة الريان',
    description:
      'The store’s name in the `Accept-Language` language (Arabic by default).',
  })
  name!: string;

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
    description: 'The day’s capacity per vendor (the sum of its slots’).',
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
}
