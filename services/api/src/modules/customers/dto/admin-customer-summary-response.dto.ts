import { ApiProperty } from '@nestjs/swagger';
import { CUSTOMER_ACCOUNT_STATUSES } from '../customer-account-statuses.constants';

/** A customer in the admin list. */
export class AdminCustomerSummaryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1b2c3d4e-0000-4000-8000-000000000002',
    description: 'The customer (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'محمد العتيبي',
    description: 'Their name; null if not set.',
  })
  name!: string | null;

  @ApiProperty({
    example: '+966500000002',
    description: 'Their mobile, E.164.',
  })
  phone!: string;

  @ApiProperty({
    enum: CUSTOMER_ACCOUNT_STATUSES,
    example: 'active',
    description: '`blocked`: signing in and ordering are refused.',
  })
  status!: (typeof CUSTOMER_ACCOUNT_STATUSES)[number];

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'Orders placed (paid or cash on delivery).',
  })
  ordersCount!: number;

  @ApiProperty({
    type: 'integer',
    example: 120_000,
    description: 'What they paid, net of refunds, in halalas.',
  })
  totalSpentHalalas!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T09:00:00.000Z',
    description: 'Their last order (UTC); null if none.',
  })
  lastOrderAt!: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-11-01T09:00:00.000Z',
    description: 'When they signed up (UTC).',
  })
  createdAt!: Date;
}
