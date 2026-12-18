import { ApiProperty } from '@nestjs/swagger';
import { CHARITY_CONTRIBUTION_STATUSES } from '../../domain/charity-contribution-statuses.constants';
import { CHARITY_INTENTIONS } from '../../domain/charity-intentions.constants';

/** One contribution to a sacrifice, as admins see it. */
export class AdminCharityContributionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    description: 'The contribution (UUID).',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    example: '6b5a4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d',
    description: 'The customer (UUID).',
  })
  customerId!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'خالد العتيبي',
    description:
      'The customer’s name; null if they have none or deleted the account.',
  })
  customerName!: string | null;

  @ApiProperty({ type: 'integer', example: 1, description: 'How many shares.' })
  shares!: number;

  @ApiProperty({
    type: 'integer',
    example: 120_000,
    description: 'What it cost, in halalas.',
  })
  amountHalalas!: number;

  @ApiProperty({
    enum: CHARITY_INTENTIONS,
    enumName: 'CharityIntention',
    example: 'on_behalf',
    description: 'The intention.',
  })
  intention!: (typeof CHARITY_INTENTIONS)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'والدي رحمه الله',
    description: 'Whom it is for; null with `self`.',
  })
  onBehalfOf!: string | null;

  @ApiProperty({
    enum: CHARITY_CONTRIBUTION_STATUSES,
    enumName: 'CharityContributionStatus',
    example: 'paid',
    description: 'Where its payment is.',
  })
  status!: (typeof CHARITY_CONTRIBUTION_STATUSES)[number];

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T09:05:00.000Z',
    description: 'When it was paid (UTC); null before.',
  })
  paidAt!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
