import { ApiProperty } from '@nestjs/swagger';

/** The banner of jobs no kitchen can take: unassigned jobs of the day without a candidate now. */
export class CookingJobsNoKitchenResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 3,
    description:
      'The `unassigned` jobs of `date` that have no available kitchen right now; 0: hide the banner.',
  })
  count!: number;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-24T06:00:00.000Z',
    description:
      'The earliest `assignBy` among them (UTC); null when `count` is 0.',
  })
  assignBy!: Date | null;
}
