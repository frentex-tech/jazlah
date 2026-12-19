import { ApiProperty } from '@nestjs/swagger';

/** What cancelling an order now gives back, before the customer confirms. */
export class CancellationQuoteResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 22_500,
    description: 'The items, after discounts, in halalas.',
  })
  itemsHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 1500,
    description: 'The delivery fee, in halalas; 0 for pickup.',
  })
  deliveryFeeHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'The cancellation fee kept, in halalas (a setting; 0 before preparing by default).',
  })
  cancellationFeeHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 24_000,
    description:
      'What comes back, in halalas: what was paid minus the fee. 0 for an unpaid order.',
  })
  refundHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether the refund can go back to the card that paid (`refundTo: card`); false for cash on delivery and wallet payments.',
  })
  originalAllowed!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '4242',
    description:
      'The last 4 digits of that card; null when it cannot go back to a card.',
  })
  cardLast4!: string | null;
}
