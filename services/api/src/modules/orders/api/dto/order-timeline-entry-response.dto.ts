import { ApiProperty } from '@nestjs/swagger';
import { PAYMENT_OCCASION_PARTS } from '@modules/payments';
import { ORDER_TIMELINE_KINDS } from '../../domain/order-timeline-kinds.constants';

/** One thing that happened to the order, for the admin's timeline (ADM-DSH-2). */
export class OrderTimelineEntryResponseDto {
  @ApiProperty({
    example: '2026-12-21T09:30:00.000Z',
    description: 'When it happened (UTC).',
  })
  at!: Date;

  @ApiProperty({
    enum: ORDER_TIMELINE_KINDS,
    enumName: 'OrderTimelineKind',
    example: 'refund_created',
    description:
      'What happened: a status move, a card payment captured or failed, the wallet part paid or given back, a refund (its status now in the label), a courier assigned, a delivery rescheduled (to the date in the label), a complaint opened, resolved or rejected, a cooking job given to a kitchen, its meat sent, received by the kitchen, cooking started, ready, its day moved (to the date in the label) (KIT-API-2).',
  })
  kind!: (typeof ORDER_TIMELINE_KINDS)[number];

  @ApiProperty({
    example: 'استرداد إلى المحفظة (تم)',
    description: 'What to show, in Arabic.',
  })
  labelAr!: string;

  @ApiProperty({
    example: 'Refund to the wallet (succeeded)',
    description: 'What to show, in English.',
  })
  labelEn!: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 3_400,
    description:
      'Payments, wallet moves and refunds: the amount in halalas; null for the other kinds.',
  })
  amountHalalas!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'سارة',
    description:
      'Who did it, when known: a staff member’s name (or phone, for an admin without a staff profile), the customer, or the store; the admin who made a refund; null for the system, payments and wallet moves.',
  })
  actorName!: string | null;

  @ApiProperty({
    enum: PAYMENT_OCCASION_PARTS,
    enumName: 'PaymentOccasionPart',
    nullable: true,
    // Always sent; optional in the schema so clients' timeline fixtures written before it stay valid.
    required: false,
    example: null,
    description:
      'A payment line of an occasion order: the part it paid (`deposit`, `balance`, `full`; each captured payment is its own line). Null for every other line.',
  })
  occasionPart!: (typeof PAYMENT_OCCASION_PARTS)[number] | null;
}
