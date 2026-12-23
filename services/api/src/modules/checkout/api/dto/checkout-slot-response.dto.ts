import { ApiProperty } from '@nestjs/swagger';

/** One slot of an Eid al-Adha season day for the cart's store (#131, adha contract §4.3). */
export class CheckoutSlotResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1b2c3d4-0000-4000-8000-000000000002',
    description:
      'The slot; send it as `slotId` to PATCH /v1/customer/cart/fulfilment.',
  })
  id!: string;

  @ApiProperty({ example: '13:00', description: 'Start, Riyadh `HH:mm`.' })
  start!: string;

  @ApiProperty({ example: '17:00', description: 'End, Riyadh `HH:mm`.' })
  end!: string;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'Carcasses the store takes in the slot.',
  })
  capacity!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description:
      'Carcasses still free for the store: capacity − booked, never below 0.',
  })
  remaining!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether `remaining` covers the cart’s carcasses (the sum of its Adha quantities); false: shown full.',
  })
  isAvailable!: boolean;
}
