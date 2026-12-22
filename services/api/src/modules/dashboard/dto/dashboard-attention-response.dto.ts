import { ApiProperty } from '@nestjs/swagger';

/** The "needs your attention" counts, every store's. */
export class DashboardAttentionResponseDto {
  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 2,
    description:
      'Open customer complaints: every store’s complaints still pending (neither resolved nor rejected). Never null now; nullable kept for older clients.',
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
    example: 1,
    description:
      'Vendor payouts awaiting approval: every store’s payouts in status `scheduled` (held and paid ones excluded). Never null now; nullable kept for older clients.',
  })
  payoutsAwaitingApproval!: number | null;
}
