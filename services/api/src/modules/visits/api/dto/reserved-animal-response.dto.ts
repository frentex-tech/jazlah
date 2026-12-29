import { ApiProperty } from '@nestjs/swagger';
import { PaymentMethodListResponseDto } from '@modules/checkout';
import { PaymentResponseDto } from '@modules/payments';
import { ANIMAL_DEPOSIT_METHODS } from '../../domain/animal-deposit-methods.constants';
import type { AnimalRefundStatus } from '../../domain/animal-refund-status.type';
import { RESERVED_ANIMAL_CANCEL_REASONS } from '../../domain/reserved-animal-cancel-reasons.constants';
import { RESERVED_ANIMAL_STATUSES } from '../../domain/reserved-animal-statuses.constants';
import { RESERVED_ANIMAL_CUSTOMER_ACTIONS } from '../../domain/reserved-animal-customer-actions.constants';
import { ReservedAnimalOrderResponseDto } from './reserved-animal-order-response.dto';
import { ReservedAnimalPhotoResponseDto } from './reserved-animal-photo-response.dto';
import { ReservedAnimalProductResponseDto } from './reserved-animal-product-response.dto';
import { ReservedAnimalSizeResponseDto } from './reserved-animal-size-response.dto';
import { ReservedAnimalVendorResponseDto } from './reserved-animal-vendor-response.dto';

/** A reserved animal as its customer sees it (animals.md §3.1). */
export class ReservedAnimalResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d',
    description: 'The animal (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'AN-000123',
    description: 'A readable reference: `AN-` and 6 digits, sequential.',
  })
  number!: string;

  @ApiProperty({
    enum: RESERVED_ANIMAL_STATUSES,
    enumName: 'ReservedAnimalStatus',
    example: 'deposit_paid',
    description:
      '`reserved` (deposit due), `deposit_paid`, `scheduled` (an order exists), `linked_occasion`, `slaughtered` or `cancelled`; the last two are final.',
  })
  status!: (typeof RESERVED_ANIMAL_STATUSES)[number];

  @ApiProperty({
    format: 'uuid',
    example: '8a1b2c3d-0000-4e5f-8a9b-0c1d2e3f4a5b',
    description: 'The visit booking (UUID) it was chosen in.',
  })
  bookingId!: string;

  @ApiProperty({
    type: ReservedAnimalVendorResponseDto,
    description: 'The vendor (farm).',
  })
  vendor!: ReservedAnimalVendorResponseDto;

  @ApiProperty({
    type: ReservedAnimalProductResponseDto,
    description: 'The carcass product.',
  })
  product!: ReservedAnimalProductResponseDto;

  @ApiProperty({
    type: ReservedAnimalSizeResponseDto,
    description: 'The size.',
  })
  size!: ReservedAnimalSizeResponseDto;

  @ApiProperty({
    example: 'SA-4471',
    description: 'The ear tag number.',
  })
  tagNumber!: string;

  @ApiProperty({
    type: 'number',
    nullable: true,
    example: 38.5,
    description:
      'The weight in kg, one decimal; null when the vendor didn’t enter it.',
  })
  weightKg!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 14,
    description: 'The age in months; null when the vendor didn’t enter it.',
  })
  ageMonths!: number | null;

  @ApiProperty({
    type: ReservedAnimalPhotoResponseDto,
    nullable: true,
    description: 'The photo; null without one.',
  })
  photo!: ReservedAnimalPhotoResponseDto | null;

  @ApiProperty({
    type: 'integer',
    example: 210_000,
    description:
      'The agreed price in halalas, VAT included; it includes slaughter and cutting.',
  })
  agreedPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 50_000,
    description: 'The deposit in halalas; 0 when there is no deposit step.',
  })
  depositHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 5_000,
    description:
      'The visit fee credited to this animal, in halalas, fixed at registration: only the first live animal of a booking takes it, capped at agreed − deposit; else 0.',
  })
  visitFeeCreditHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 155_000,
    description:
      'agreed − deposit − credit, never below 0, in halalas; packaging and delivery come on top when it is scheduled.',
  })
  remainingBeforeFeesHalalas!: number;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-30T09:00:00.000Z',
    description:
      'When an unpaid deposit expires and the animal is cancelled (UTC); null with no deposit step.',
  })
  depositDueAt!: Date | null;

  @ApiProperty({
    type: PaymentResponseDto,
    nullable: true,
    description:
      'The latest deposit payment attempt; null before any, and for a wallet deposit.',
  })
  depositPayment!: PaymentResponseDto | null;

  @ApiProperty({
    enum: ANIMAL_DEPOSIT_METHODS,
    enumName: 'AnimalDepositMethod',
    nullable: true,
    example: 'mada',
    description:
      'How the deposit was paid; null before it is paid. A wallet deposit has no payment record.',
  })
  depositPaidWith!: (typeof ANIMAL_DEPOSIT_METHODS)[number] | null;

  @ApiProperty({
    example: false,
    description:
      'True while the deposit payment is `initiated`: show «جاري تأكيد الدفع» / "Confirming your payment".',
  })
  paymentPending!: boolean;

  @ApiProperty({
    enum: ['pending', 'refunded'],
    enumName: 'AnimalRefundStatus',
    nullable: true,
    example: null,
    description:
      'The refund of a paid deposit after a vendor cancel: `pending` until a card refund is confirmed, `refunded` once done; else null.',
  })
  refundStatus!: AnimalRefundStatus | null;

  @ApiProperty({
    type: PaymentMethodListResponseDto,
    nullable: true,
    description:
      'The deposit’s methods (`mada`, `card`, and `wallet` while the wallet is on, unavailable with INSUFFICIENT_BALANCE below the deposit), `totalHalalas` = the deposit; null unless `reserved`.',
  })
  paymentMethods!: PaymentMethodListResponseDto | null;

  @ApiProperty({
    type: ReservedAnimalOrderResponseDto,
    nullable: true,
    description: 'The current schedule order; null when there is none.',
  })
  order!: ReservedAnimalOrderResponseDto | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'The linked occasion request (UUID) while `linked_occasion`; else null.',
  })
  occasionRequestId!: string | null;

  @ApiProperty({
    enum: RESERVED_ANIMAL_CANCEL_REASONS,
    enumName: 'ReservedAnimalCancelReason',
    nullable: true,
    example: null,
    description:
      'Why it was cancelled (`deposit_expired`, `customer_cancelled`, `vendor_cancelled`); null unless `cancelled`.',
  })
  cancelReason!: (typeof RESERVED_ANIMAL_CANCEL_REASONS)[number] | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The vendor’s note on a vendor cancel; else null.',
  })
  cancelNote!: string | null;

  @ApiProperty({
    enum: RESERVED_ANIMAL_CUSTOMER_ACTIONS,
    enumName: 'ReservedAnimalCustomerAction',
    isArray: true,
    example: ['schedule', 'cancel'],
    description:
      'What the customer can do now, in display order, computed on the server: show only these.',
  })
  allowedActions!: (typeof RESERVED_ANIMAL_CUSTOMER_ACTIONS)[number][];

  @ApiProperty({
    type: Date,
    example: '2026-12-28T09:00:00.000Z',
    description: 'When the vendor registered it (UTC).',
  })
  registeredAt!: Date;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-28T10:06:12.000Z',
    description: 'When the deposit was paid (UTC); null before.',
  })
  depositPaidAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When it was last scheduled (UTC); null before.',
  })
  scheduledAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When it was slaughtered (UTC); null before.',
  })
  slaughteredAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When it was cancelled (UTC); null unless cancelled.',
  })
  cancelledAt!: Date | null;

  @ApiProperty({
    type: Date,
    example: '2026-12-28T10:06:12.000Z',
    description: 'When it last changed (UTC).',
  })
  updatedAt!: Date;
}
