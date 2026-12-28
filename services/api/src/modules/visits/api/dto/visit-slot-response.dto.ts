import { ApiProperty } from '@nestjs/swagger';

/** One slot of a template or an override (§3.6). */
export class VisitSlotResponseDto {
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
}
