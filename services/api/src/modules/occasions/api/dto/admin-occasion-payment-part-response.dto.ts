import { ApiProperty } from '@nestjs/swagger';
import { OCCASION_PAYMENT_PART_KINDS } from '../../domain/occasion-payment-part-kinds.constants';
import { OCCASION_PAYMENT_PART_STATUSES } from '../../domain/occasion-payment-part-statuses.constants';

/** One part of a request’s payment: the deposit, the balance, or the full amount. */
export class AdminOccasionPaymentPartResponseDto {
  @ApiProperty({
    enum: OCCASION_PAYMENT_PART_KINDS,
    enumName: 'OccasionPaymentPartKind',
    example: 'deposit',
    description: 'Which part.',
  })
  part!: (typeof OCCASION_PAYMENT_PART_KINDS)[number];

  @ApiProperty({
    enum: OCCASION_PAYMENT_PART_STATUSES,
    enumName: 'OccasionPaymentPartStatus',
    example: 'locked',
    description:
      'Where it is: `locked` (not payable yet), `due`, `pending`, `paid`, `cod`, `refunded`.',
  })
  status!: (typeof OCCASION_PAYMENT_PART_STATUSES)[number];

  @ApiProperty({ type: 'integer', example: 299570, description: 'In halalas.' })
  amountHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description: 'How much of it was refunded, in halalas.',
  })
  refundedHalalas!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The method that paid it, or `cod`; null until paid.',
  })
  method!: string | null;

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
      'When the balance can be paid (UTC); null for the other parts and before the deposit.',
  })
  opensAt!: string | null;
}
