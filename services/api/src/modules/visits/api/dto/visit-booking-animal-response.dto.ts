import { ApiProperty } from '@nestjs/swagger';
import { RESERVED_ANIMAL_STATUSES } from '../../domain/reserved-animal-statuses.constants';

/** An animal registered from a booking, in the booking detail (animals.md §4.5); open it with `GET /v1/customer/animals/:id`. */
export class VisitBookingAnimalResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d',
    description: 'The animal (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'AN-000123',
    description: 'A readable reference: `AN-` and 6 digits, sequential.',
  })
  number!: string;

  @ApiProperty({
    enum: RESERVED_ANIMAL_STATUSES,
    enumName: 'ReservedAnimalStatus',
    example: 'deposit_paid',
    description:
      '`reserved` (deposit due), `deposit_paid`, `scheduled` (an order exists), `linked_occasion`, `slaughtered` or `cancelled`; the last two are final.',
  })
  status!: (typeof RESERVED_ANIMAL_STATUSES)[number];

  @ApiProperty({ example: 'SA-4471', description: 'The ear tag number.' })
  tagNumber!: string;

  @ApiProperty({
    type: 'integer',
    example: 210_000,
    description:
      'The agreed price in halalas, VAT included; it includes slaughter and cutting.',
  })
  agreedPriceHalalas!: number;
}
