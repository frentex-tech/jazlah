import { ApiProperty } from '@nestjs/swagger';

/** The wallet refund that replaced a card refund. */
export class CardRefundToWalletResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description:
      'The new refund to the wallet (UUID), `succeeded`; the card refund is now `failed`.',
  })
  refundId!: string;

  @ApiProperty({
    type: 'integer',
    example: 12345,
    description:
      'How much went to the wallet, in halalas: the card refund’s amount.',
  })
  amountHalalas!: number;
}
