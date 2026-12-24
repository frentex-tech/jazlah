import { ApiProperty } from '@nestjs/swagger';

/** The Eid al-Adha slot chosen for the cart (#131, adha contract §4.4). */
export class CartSlotResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1b2c3d4-0000-4000-8000-000000000002',
    description: 'The slot.',
  })
  id!: string;

  @ApiProperty({ example: '13:00', description: 'Start, Riyadh `HH:mm`.' })
  start!: string;

  @ApiProperty({ example: '17:00', description: 'End, Riyadh `HH:mm`.' })
  end!: string;
}
