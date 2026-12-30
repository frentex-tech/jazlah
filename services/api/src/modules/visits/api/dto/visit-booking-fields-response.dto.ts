import { ApiProperty } from '@nestjs/swagger';
import { VISIT_BOOKING_STATUSES } from '../../domain/visit-booking-statuses.constants';
import type { VisitBookingStatus } from '../../domain/visit-booking-status.type';

/** What every audience's booking shows (visits.md §3.4); each view extends it. */
export class VisitBookingFieldsResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21',
    description: 'The booking.',
  })
  id!: string;

  @ApiProperty({
    example: 'VS-4821',
    description: 'The booking number people quote, `VS-<n>` from 1001.',
  })
  number!: string;

  @ApiProperty({
    enum: VISIT_BOOKING_STATUSES,
    enumName: 'VisitBookingStatus',
    example: 'booked',
    description:
      '«بانتظار الدفع» `pending_payment`, «مؤكدة» `booked`, «تم الحضور» `checked_in`, «تمت الزيارة» `completed`, «ملغاة» `cancelled`, «لم يحضر» `no_show`, «انتهت مهلة الدفع» `expired`.',
  })
  status!: VisitBookingStatus;

  @ApiProperty({
    format: 'date',
    example: '2027-01-07',
    description: 'The visit day (Riyadh).',
  })
  date!: string;

  @ApiProperty({
    example: '16:00',
    description: 'The slot start, `HH:mm` Riyadh.',
  })
  start!: string;

  @ApiProperty({
    example: '19:00',
    description: 'The slot end, `HH:mm` Riyadh.',
  })
  end!: string;

  @ApiProperty({
    example: '2027-01-07T13:00:00.000Z',
    description: 'When the slot starts (UTC instant).',
  })
  startsAt!: Date;

  @ApiProperty({
    example: '2027-01-07T16:00:00.000Z',
    description: 'When the slot ends (UTC instant).',
  })
  endsAt!: Date;

  @ApiProperty({ example: 3, description: 'Visitors; each takes a seat.' })
  visitors!: number;

  @ApiProperty({
    example: 5000,
    description: 'The visit fee in halalas, copied when booked; 0 is free.',
  })
  feeHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether the fee may come off an animal registered from this visit, copied when booked.',
  })
  feeCreditAvailable!: boolean;

  @ApiProperty({
    example: 0,
    description:
      'What an animal registered from this booking may take off its price: the fee when credit is allowed, it was paid and not refunded, and the booking is `checked_in` or `completed`; 0 once an animal took it (even one cancelled since), and otherwise.',
  })
  feeCreditHalalas!: number;

  @ApiProperty({
    type: String,
    enum: ['mada', 'card', 'wallet'],
    nullable: true,
    example: 'card',
    description: 'How the fee was paid; null when free or not paid yet.',
  })
  paidWith!: 'mada' | 'card' | 'wallet' | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2027-01-02T10:01:12.000Z',
    description: 'When the fee was paid; null when not.',
  })
  feePaidAt!: Date | null;

  @ApiProperty({
    type: String,
    enum: ['customer', 'vendor'],
    nullable: true,
    example: null,
    description: 'Who cancelled; null unless `cancelled`.',
  })
  cancelledBy!: 'customer' | 'vendor' | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The vendor’s reason, or the customer’s optional one.',
  })
  cancelReason!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description:
      'Set on `cancelled` and `expired`: halalas owed back (0 when none); null otherwise.',
  })
  refundHalalas!: number | null;

  @ApiProperty({
    type: String,
    enum: ['pending', 'refunded'],
    nullable: true,
    example: null,
    description:
      '`pending` while a card refund waits for the provider, `refunded` once done (a wallet refund at once); null when nothing is owed.',
  })
  refundStatus!: 'pending' | 'refunded' | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2027-01-02T10:01:12.000Z',
    description: 'When it became `booked`; null before.',
  })
  bookedAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When the vendor checked the visitors in.',
  })
  checkedInAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When it became `completed`.',
  })
  completedAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When it was cancelled.',
  })
  cancelledAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When it became `no_show`.',
  })
  noShowAt!: Date | null;

  @ApiProperty({
    example: '2027-01-02T10:00:05.000Z',
    description: 'When the customer booked.',
  })
  createdAt!: Date;
}
