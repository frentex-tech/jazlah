import { ApiProperty } from '@nestjs/swagger';

/** The "needs your attention" counts; null where the feature is not built yet. */
export class DashboardAttentionResponseDto {
  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: null,
    description:
      'Open customer complaints. Always null for now: complaints are not built yet.',
  })
  openComplaints!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description:
      'Late orders: still open (not delivered, collected, cancelled or returned, and not unpaid) with a fulfilment day before today.',
  })
  lateShipments!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: null,
    description:
      'Vendor payouts waiting for approval. Always null for now: payouts (finance) are not built yet.',
  })
  payoutsAwaitingApproval!: number | null;
}
