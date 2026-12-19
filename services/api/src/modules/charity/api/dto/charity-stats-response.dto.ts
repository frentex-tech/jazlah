import { ApiProperty } from '@nestjs/swagger';

/** Sahm Al-Khair this month, for the customer app's banner. */
export class CharityStatsResponseDto {
  @ApiProperty({
    example: '2026-12',
    description:
      'The month, Riyadh calendar `yyyy-MM`: the current one, so far.',
  })
  month!: string;

  @ApiProperty({
    type: 'integer',
    example: 91,
    description: 'Shares paid this month.',
  })
  sharesCount!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'Batches executed this month.',
  })
  sacrificesExecuted!: number;

  @ApiProperty({
    type: 'integer',
    example: 140,
    description:
      'Families the batches executed this month served, as recorded at execution (a batch without the figure adds 0).',
  })
  familiesServed!: number;
}
