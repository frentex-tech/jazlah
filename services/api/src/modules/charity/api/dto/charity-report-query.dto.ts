import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';

/** A period of the charity report, as Riyadh calendar days, both included. */
export class CharityReportQueryDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-01',
    description: 'The first day (Asia/Riyadh), YYYY-MM-DD.',
  })
  @IsISO8601({ strict: true })
  from!: string;

  @ApiProperty({
    format: 'date',
    example: '2026-12-31',
    description:
      'The last day (Asia/Riyadh), YYYY-MM-DD, not before `from`, at most 366 days after it.',
  })
  @IsISO8601({ strict: true })
  to!: string;
}
