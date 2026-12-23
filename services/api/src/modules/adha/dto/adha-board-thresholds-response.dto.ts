import { ApiProperty } from '@nestjs/swagger';

/** The board's fixed thresholds. */
export class AdhaBoardThresholdsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 80,
    description: 'From this percent booked, `almost_full` (fixed in code).',
  })
  almostFullPercent!: number;
}
