import { ApiProperty } from '@nestjs/swagger';

/** A slot of a season day for one vendor: its capacity and what is left. */
export class AdhaVendorSlotResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1b2c3d4-0000-4000-8000-000000000002',
    description: 'The slot (UUID): send it as `slotId` when choosing the day.',
  })
  id!: string;

  @ApiProperty({ example: '13:00', description: 'Start, Riyadh `HH:mm`.' })
  start!: string;

  @ApiProperty({ example: '17:00', description: 'End, Riyadh `HH:mm`.' })
  end!: string;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description: 'Carcasses the vendor takes in this slot.',
  })
  capacity!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description:
      'Carcasses left for the vendor: capacity − booked (orders not cancelled; an unpaid order past its expiry released), never below 0.',
  })
  remaining!: number;

  @ApiProperty({
    example: true,
    description: 'False when `remaining` is 0.',
  })
  isAvailable!: boolean;
}
