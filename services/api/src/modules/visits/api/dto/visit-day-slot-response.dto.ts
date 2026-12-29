import { ApiProperty } from '@nestjs/swagger';

/** A slot customers can pick (§3.1). */
export class VisitDaySlotResponseDto {
  @ApiProperty({
    example: '09:00',
    description: 'Start, Riyadh time, `HH:mm`.',
  })
  start!: string;

  @ApiProperty({ example: '12:00', description: 'End, Riyadh time, `HH:mm`.' })
  end!: string;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'Visitors the slot takes.',
  })
  capacity!: number;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'Seats left, never below 0.',
  })
  remaining!: number;

  @ApiProperty({ example: true, description: '`remaining > 0`.' })
  available!: boolean;
}
