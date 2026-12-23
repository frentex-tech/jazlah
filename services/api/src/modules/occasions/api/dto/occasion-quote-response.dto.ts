import { ApiProperty } from '@nestjs/swagger';

/** The price the customer accepts («عرض السعر»): automatic (the estimate) or an admin’s. */
export class OccasionQuoteResponseDto {
  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: null,
    description:
      'The admin’s price per carcass, halalas, VAT included; null on an automatic quote.',
  })
  carcassUnitHalalas!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'Services (slaughter, cutting, packing), halalas; 0 on an automatic quote.',
  })
  servicesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 2_500,
    description: 'Delivery, halalas; 0 for pickup.',
  })
  deliveryHalalas!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The admin’s note to the customer; null when none.',
  })
  note!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T09:00:00.000Z',
    description: 'When it was quoted (UTC).',
  })
  quotedAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-06T09:00:00.000Z',
    description:
      'Until when it can be accepted and the first payment made (UTC); «العرض صالح حتى».',
  })
  expiresAt!: string;
}
