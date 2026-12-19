import { ApiProperty } from '@nestjs/swagger';

/** How many stories are in each state: the review tabs' counts. */
export class StoryCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'Waiting for review.',
  })
  pending!: number;

  @ApiProperty({
    type: 'integer',
    example: 37,
    description: 'Approved, live or expired.',
  })
  approved!: number;

  @ApiProperty({ type: 'integer', example: 2, description: 'Rejected.' })
  rejected!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Hidden after publishing.',
  })
  hidden!: number;
}
