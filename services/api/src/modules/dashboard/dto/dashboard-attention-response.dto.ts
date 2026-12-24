import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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

  @ApiPropertyOptional({
    type: 'integer',
    example: 0,
    description:
      'Cooking jobs without a kitchen (KIT-API-2): the unassigned jobs due today or tomorrow that no kitchen can take now; 0 while `features.kitchens` is off. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  cookingJobsWithoutKitchen!: number;
}
