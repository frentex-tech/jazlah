import { ApiProperty } from '@nestjs/swagger';
import { COMPLAINT_PRIORITIES } from '../complaint-priorities.constants';
import { COMPLAINT_REASONS } from '../complaint-reasons.constants';
import { COMPLAINT_STATUSES } from '../complaint-statuses.constants';
import { ComplaintAssigneeResponseDto } from './complaint-assignee-response.dto';
import { ComplaintCustomerResponseDto } from './complaint-customer-response.dto';
import { ComplaintOrderResponseDto } from './complaint-order-response.dto';
import { REFUND_CHOICES } from '@modules/orders';

/** A complaint as admins see it. */
export class AdminComplaintResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9d2f1a7b-3c4e-4f5a-8b6c-7d8e9f0a1b2c',
    description: 'The complaint (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'C-3021', description: 'Its number.' })
  number!: string;

  @ApiProperty({
    enum: COMPLAINT_REASONS,
    example: 'quality',
    description: 'What it is about.',
  })
  reason!: (typeof COMPLAINT_REASONS)[number];

  @ApiProperty({
    enum: COMPLAINT_PRIORITIES,
    example: 'normal',
    description: '`urgent` once escalated.',
  })
  priority!: (typeof COMPLAINT_PRIORITIES)[number];

  @ApiProperty({
    enum: COMPLAINT_STATUSES,
    example: 'pending',
    description: 'Where it stands.',
  })
  status!: (typeof COMPLAINT_STATUSES)[number];

  @ApiProperty({
    example: 'اللحم وصل وفيه ريحة غير طبيعية',
    description: 'What the customer wrote.',
  })
  text!: string;

  @ApiProperty({
    type: [String],
    example: ['https://files.jazla-sa.com/complaints/1.jpg'],
    description: 'The photos, short-lived links.',
  })
  photoUrls!: string[];

  @ApiProperty({
    type: ComplaintCustomerResponseDto,
    description: 'Who complained.',
  })
  customer!: ComplaintCustomerResponseDto;

  @ApiProperty({ type: ComplaintOrderResponseDto, description: 'The order.' })
  order!: ComplaintOrderResponseDto;

  @ApiProperty({
    type: ComplaintAssigneeResponseDto,
    nullable: true,
    description: 'Who handles it; null when nobody is assigned.',
  })
  assignee!: ComplaintAssigneeResponseDto | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'نعتذر منك، رجعنا لك المبلغ في المحفظة',
    description: 'The answer the customer sees; null while pending.',
  })
  replyToCustomer!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'تم التواصل مع المتجر',
    description: 'The internal note; null if none.',
  })
  note!: string | null;

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description: 'The refund given, in halalas; 0 for none.',
  })
  refundHalalas!: number;

  @ApiProperty({
    enum: REFUND_CHOICES,
    nullable: true,
    example: 'wallet',
    description:
      'Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.',
  })
  refundDestination!: (typeof REFUND_CHOICES)[number] | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When it was sent (UTC).',
  })
  createdAt!: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T12:00:00.000Z',
    description: 'When it was resolved or rejected (UTC); null while pending.',
  })
  resolvedAt!: Date | null;

  @ApiProperty({
    type: ComplaintAssigneeResponseDto,
    nullable: true,
    description: 'Who resolved or rejected it; null while pending.',
  })
  resolvedBy!: ComplaintAssigneeResponseDto | null;
}
