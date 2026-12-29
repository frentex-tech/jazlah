import { ApiProperty } from '@nestjs/swagger';

/** The carcass product the animal is. */
export class ReservedAnimalProductResponseDto {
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
    type: String,
    nullable: true,
    example: 'https://cdn.jazla-sa.com/products/naimi.webp',
    description: 'The product’s first image; null when it has none.',
  })
  imageUrl!: string | null;
}
