import { ApiProperty } from '@nestjs/swagger';

/** The seller application counts per status, whatever the filters (contract §5.2). */
export class AdminFeedSellerApplicationCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'Pending applications.',
  })
  pending!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'Approved applications.',
  })
  approved!: number;

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'Rejected applications.',
  })
  rejected!: number;
}
