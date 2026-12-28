import { ApiProperty } from '@nestjs/swagger';
import { OccasionAnimalRefResponseDto } from './occasion-animal-ref-response.dto';

/** The reserved animal linked to an occasion request (animals.md §4.4); its deposit and credit count as paid. */
export class OccasionLinkedAnimalResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b5c2a4e-8f1d-4c3b-9a7e-6d2f1e0c9b8a',
    description: 'The animal (UUID; GET /v1/customer/animals/{id}).',
  })
  id!: string;

  @ApiProperty({
    example: 'AN-000123',
    description: 'A readable reference: `AN-` and 6 digits.',
  })
  number!: string;

  @ApiProperty({
    type: OccasionAnimalRefResponseDto,
    description: 'Its product.',
  })
  product!: OccasionAnimalRefResponseDto;

  @ApiProperty({ type: OccasionAnimalRefResponseDto, description: 'Its size.' })
  size!: OccasionAnimalRefResponseDto;

  @ApiProperty({ example: 'A-1042', description: 'The ear tag number.' })
  tagNumber!: string;

  @ApiProperty({
    type: 'integer',
    example: 210_000,
    description:
      'The agreed price, halalas; the quote’s animal line carries it.',
  })
  agreedPriceHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 50_000,
    description: 'The deposit paid for the animal, halalas.',
  })
  depositHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 5_000,
    description: 'The farm-visit fee credited to the animal, halalas.',
  })
  visitFeeCreditHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 55_000,
    description: 'Already paid toward the occasion: deposit + credit, halalas.',
  })
  prepaidHalalas!: number;
}
