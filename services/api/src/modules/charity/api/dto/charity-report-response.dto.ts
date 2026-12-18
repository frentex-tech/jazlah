import { ApiProperty } from '@nestjs/swagger';

/** Contributions and executions in a period (FR-CHR-03). */
export class CharityReportResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 84,
    description: 'Paid contributions in the period.',
  })
  contributionsCount!: number;

  @ApiProperty({
    type: 'integer',
    example: 91,
    description: 'Shares they bought.',
  })
  sharesSold!: number;

  @ApiProperty({
    type: 'integer',
    example: 10_920_000,
    description: 'What they paid, in halalas.',
  })
  amountHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 61,
    description: 'Distinct customers who contributed.',
  })
  contributorsCount!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'Sacrifices executed in the period.',
  })
  sacrificesExecuted!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Sacrifices full and waiting to be executed now.',
  })
  sacrificesFull!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Sacrifices open now.',
  })
  sacrificesOpen!: number;
}
