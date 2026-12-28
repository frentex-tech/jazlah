import { ApiProperty } from '@nestjs/swagger';
import { ReservedAnimalResponseDto } from './reserved-animal-response.dto';

/** One page of the customer's animals, newest registered first. */
export class ReservedAnimalPageResponseDto {
  @ApiProperty({
    type: [ReservedAnimalResponseDto],
    description: 'The animals on this page.',
  })
  items!: ReservedAnimalResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0yOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
