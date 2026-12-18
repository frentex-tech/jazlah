import { ApiProperty } from '@nestjs/swagger';
import { CHARITY_CONTRIBUTION_STATUSES } from '../../domain/charity-contribution-statuses.constants';
import { CHARITY_INTENTIONS } from '../../domain/charity-intentions.constants';
import { CharitySacrificeResponseDto } from './charity-sacrifice-response.dto';

/** A customer’s contribution: shares of one sacrifice. */
export class CharityContributionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    description: 'The contribution (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: CharitySacrificeResponseDto,
    description:
      'The sacrifice, with its proof once executed («صدقاتي والتوثيق»).',
  })
  sacrifice!: CharitySacrificeResponseDto;

  @ApiProperty({ type: 'integer', example: 1, description: 'How many shares.' })
  shares!: number;

  @ApiProperty({
    type: 'integer',
    example: 120_000,
    description: 'What it costs, in halalas, VAT included.',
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
    description:
      'Where its payment is. Whether the sacrifice is executed is `sacrifice.status`.',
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
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T09:20:00.000Z',
    description:
      'Until when an unpaid contribution holds its shares (UTC); null once paid or failed.',
  })
  expiresAt!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
