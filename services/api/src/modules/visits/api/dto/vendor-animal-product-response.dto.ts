import { ApiProperty } from '@nestjs/swagger';
import { ReservedAnimalSizeResponseDto } from './reserved-animal-size-response.dto';

/** An active carcass product of the vendor, for the register form. */
export class VendorAnimalProductResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a',
    description: 'The id (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'نعيمي', description: 'The Arabic name.' })
  nameAr!: string;

  @ApiProperty({ example: 'Naimi', description: 'The English name.' })
  nameEn!: string;

  @ApiProperty({
    type: [ReservedAnimalSizeResponseDto],
    description: 'Its sizes.',
  })
  sizes!: ReservedAnimalSizeResponseDto[];
}
