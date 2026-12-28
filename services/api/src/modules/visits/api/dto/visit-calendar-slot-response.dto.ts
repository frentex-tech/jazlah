import { ApiProperty } from '@nestjs/swagger';

/** A slot of the vendor calendar (§5.3). */
export class VisitCalendarSlotResponseDto {
  @ApiProperty({
    example: '16:00',
    description: 'Start, Riyadh time, `HH:mm`.',
  })
  start!: string;

  @ApiProperty({ example: '19:00', description: 'End, Riyadh time, `HH:mm`.' })
  end!: string;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'Visitors the slot takes.',
  })
  capacity!: number;

  @ApiProperty({
    type: 'integer',
    example: 17,
    description: 'Seats taken (visitors), pending payments included.',
  })
  booked!: number;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'Seats left, never below 0.',
  })
  remaining!: number;
}
