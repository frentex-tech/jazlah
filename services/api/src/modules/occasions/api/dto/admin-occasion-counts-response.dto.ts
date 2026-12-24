import { ApiProperty } from '@nestjs/swagger';

/** How many occasion requests are in each status, whatever the filters. */
export class AdminOccasionCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'Requests awaiting a quote.',
  })
  needs_quote!: number;

  @ApiProperty({ type: 'integer', example: 5, description: 'Requests quoted.' })
  quoted!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Requests accepted.',
  })
  accepted!: number;

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'Requests with the deposit paid.',
  })
  deposit_paid!: number;

  @ApiProperty({
    type: 'integer',
    example: 6,
    description: 'Requests confirmed.',
  })
  scheduled!: number;

  @ApiProperty({
    type: 'integer',
    example: 40,
    description: 'Requests delivered.',
  })
  fulfilled!: number;

  @ApiProperty({
    type: 'integer',
    example: 7,
    description: 'Requests cancelled.',
  })
  cancelled!: number;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description: 'Requests whose quote expired.',
  })
  expired!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description:
      'Requests whose balance is past due: `deposit_paid`, marked overdue at `balanceDueAt`.',
  })
  balanceOverdue!: number;
}
