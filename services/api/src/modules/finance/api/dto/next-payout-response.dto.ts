import { ApiProperty } from '@nestjs/swagger';

/** The store's next payout, as far as it is known now. */
export class NextPayoutResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-13',
    description:
      'The Riyadh day it is due: a scheduled payout’s day, else the next payout day.',
  })
  date!: string;

  @ApiProperty({
    type: 'integer',
    example: 486000,
    description:
      'Its amount in halalas: a scheduled payout’s, else the positive balance now.',
  })
  amountHalalas!: number;
}
