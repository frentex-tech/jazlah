import { ApiProperty } from '@nestjs/swagger';

/** A cutting style the animal’s product offers. */
export class AnimalCuttingStyleResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
    description: 'The id (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'تقطيع مفطّح', description: 'The Arabic name.' })
  nameAr!: string;

  @ApiProperty({ example: 'Mafatah cut', description: 'The English name.' })
  nameEn!: string;

  @ApiProperty({
    example: true,
    description: 'Whether it is the product’s default cut.',
  })
  isDefault!: boolean;
}
