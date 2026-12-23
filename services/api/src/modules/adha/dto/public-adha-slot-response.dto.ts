import { ApiProperty } from '@nestjs/swagger';

/** A slot of a season day, as customers see it (no capacity: it is per vendor). */
export class PublicAdhaSlotResponseDto {
  @ApiProperty({ example: '07:00', description: 'Start, Riyadh `HH:mm`.' })
  start!: string;

  @ApiProperty({ example: '11:00', description: 'End, Riyadh `HH:mm`.' })
  end!: string;
}
