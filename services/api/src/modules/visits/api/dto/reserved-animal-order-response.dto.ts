import { ApiProperty } from '@nestjs/swagger';
import { ORDER_STATUSES } from '@modules/orders';

/** The animal's current schedule order. */
export class ReservedAnimalOrderResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '2b1c0d9e-8f7a-4b6c-9d5e-4f3a2b1c0d9e',
    description: 'The order (UUID); open it in the order screens.',
  })
  id!: string;

  @ApiProperty({
    example: 'JZ-270104-0042',
    description: 'The order number customers and staff quote.',
  })
  number!: string;

  @ApiProperty({
    enum: ORDER_STATUSES,
    enumName: 'OrderStatus',
    example: 'pending_payment',
    description: 'The order’s status.',
  })
  status!: (typeof ORDER_STATUSES)[number];

  @ApiProperty({
    example: '2027-01-04',
    description: 'The delivery or pickup day, Riyadh calendar `yyyy-MM-dd`.',
  })
  fulfilmentDate!: string;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-29T10:15:00.000Z',
    description:
      'The end of the payment window while `pending_payment`; else null.',
  })
  expiresAt!: Date | null;
}
