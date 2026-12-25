import { ApiProperty } from '@nestjs/swagger';
import { OCCASION_PAYMENT_METHODS } from '../../domain/occasion-payment-methods.constants';
import { OCCASION_PAYMENT_PART_KINDS } from '../../domain/occasion-payment-part-kinds.constants';
import { OCCASION_PAYMENT_PART_STATUSES } from '../../domain/occasion-payment-part-statuses.constants';

/** One part of «الدفعات»: the deposit (العربون), the balance (الباقي), or the full amount. */
export class OccasionPaymentPartResponseDto {
  @ApiProperty({
    enum: OCCASION_PAYMENT_PART_KINDS,
    enumName: 'OccasionPaymentPartKind',
    example: 'deposit',
    description: '`deposit` and `balance`, or `full` once paid in one go.',
  })
  part!: (typeof OCCASION_PAYMENT_PART_KINDS)[number];

  @ApiProperty({
    enum: OCCASION_PAYMENT_PART_STATUSES,
    enumName: 'OccasionPaymentPartStatus',
    example: 'due',
    description:
      '`locked` (not payable yet), `due`, `pending` (a payment is under way), `paid`, `cod` (the balance in cash), `void` (a part not paid when the request was cancelled, whatever its method: nothing is due), `refunded` (whole; also a payment captured late and refunded to its card).',
  })
  status!: (typeof OCCASION_PAYMENT_PART_STATUSES)[number];

  @ApiProperty({
    type: 'integer',
    example: 90_750,
    description: 'Its amount, halalas, VAT included.',
  })
  amountHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description: 'How much of it was refunded, halalas (a partial refund).',
  })
  refundedHalalas!: number;

  @ApiProperty({
    enum: OCCASION_PAYMENT_METHODS,
    enumName: 'OccasionPaymentMethod',
    nullable: true,
    example: null,
    description: 'How it was paid, or `cod`; null until then.',
  })
  method!: (typeof OCCASION_PAYMENT_METHODS)[number] | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description: 'When it was paid (UTC); null until then.',
  })
  paidAt!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description:
      'When the balance can first be paid (UTC); null for the deposit and before it is paid.',
  })
  opensAt!: string | null;
}
