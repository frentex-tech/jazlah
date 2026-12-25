import { ApiProperty } from '@nestjs/swagger';

/** One day of a vendor’s own schedule. */
export class VendorScheduleDayResponseDto {
  @ApiProperty({
    example: '2026-12-25',
    description: 'The day, Riyadh calendar `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    example: true,
    description: 'Whether the store works that day, as the store set it.',
  })
  isOpen!: boolean;

  @ApiProperty({
    example: false,
    description: 'Whether the day was set by itself, against the week.',
  })
  isException!: boolean;

  @ApiProperty({
    enum: ['delivery', 'pickup', 'both'],
    nullable: true,
    example: null,
    description:
      'What the platform itself closed that day, whatever the store set; null: nothing.',
  })
  platformClosed!: 'delivery' | 'pickup' | 'both' | null;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'Orders already booked for the day.',
  })
  ordersBooked!: number;

  @ApiProperty({
    type: 'integer',
    example: 20,
    description:
      'The most orders the day takes: the lower of the store’s own limit and the admin’s.',
  })
  ordersLimit!: number;
}
