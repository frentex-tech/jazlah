import { ApiProperty } from '@nestjs/swagger';

/** Why a campaign's recipients were not sent to, per customer. */
export class CampaignSkippedResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 40,
    description:
      'Customers who already had a campaign that Riyadh day (one campaign a day each).',
  })
  dailyCap!: number;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description:
      'Customers who withdrew marketing consent after sending started.',
  })
  noConsent!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description:
      'Customers no longer reachable when their batch went out: blocked, deleted, made staff, or an App Review account.',
  })
  unreachable!: number;
}
