import { ApiProperty } from '@nestjs/swagger';

/** How many cooking jobs are due on one Riyadh day. */
export class CookingJobDayCountResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-24',
    description: 'The Riyadh day, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    type: 'integer',
    example: 14,
    description: 'The jobs due that day that are not cancelled; 0 for none.',
  })
  count!: number;
}
