import { ApiProperty } from '@nestjs/swagger';

/** A booking slot of a season day, as the admin manages it. */
export class AdhaSlotResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1b2c3d4-0000-4000-8000-000000000001',
    description: 'The slot’s id, kept while its day and start stay.',
  })
  id!: string;

  @ApiProperty({ example: '07:00', description: 'Start, Riyadh `HH:mm`.' })
  start!: string;

  @ApiProperty({ example: '11:00', description: 'End, Riyadh `HH:mm`.' })
  end!: string;

  @ApiProperty({
    type: 'integer',
    example: 30,
    description: 'Carcasses each vendor can take in this slot.',
  })
  capacity!: number;
}
