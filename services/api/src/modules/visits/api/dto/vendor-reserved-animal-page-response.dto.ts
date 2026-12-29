import { ApiProperty } from '@nestjs/swagger';
import { VendorReservedAnimalResponseDto } from './vendor-reserved-animal-response.dto';

/** One page of the vendor's animals, newest registered first. */
export class VendorReservedAnimalPageResponseDto {
  @ApiProperty({
    type: [VendorReservedAnimalResponseDto],
    description: 'The animals on this page.',
  })
  items!: VendorReservedAnimalResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMi0yOFQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
