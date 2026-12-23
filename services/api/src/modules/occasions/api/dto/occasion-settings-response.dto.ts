import { ApiProperty } from '@nestjs/swagger';
import { TimeWindowDto } from '@common/dto/time-window.dto';

/** The occasion rules (contract §9). */
export class OccasionSettingsResponseDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 30,
    description:
      'The deposit’s share of a quote in percent, 1 to 100 (100: no balance).',
  })
  depositPct!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 5,
    description:
      'More carcasses than this in a request: an admin quotes it. 1 to 100.',
  })
  reviewThresholdCarcasses!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100000000,
    example: 1000000,
    description:
      'An estimate above this, in halalas: an admin quotes it. 0 to 100000000.',
  })
  reviewThresholdHalalas!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 30,
    example: 1,
    description:
      'The balance is due at 00:00 Riyadh this many days before the event. 0 to 30.',
  })
  balanceDueDaysBefore!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 168,
    example: 48,
    description: 'How long a quote lasts, in hours. 1 to 168.',
  })
  quoteValidityHours!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 1000,
    example: 20,
    description: 'Occasion carcasses per event day. 1 to 1000.',
  })
  carcassesPerDay!: number;

  @ApiProperty({
    type: [TimeWindowDto],
    description:
      'The arrival windows a request can choose (Riyadh), 1 to 6, none overlapping.',
  })
  arrivalWindows!: TimeWindowDto[];

  @ApiProperty({
    type: [String],
    format: 'uuid',
    example: ['a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607'],
    description: 'The platform vendor’s products on offer, in display order.',
  })
  productIds!: string[];
}
