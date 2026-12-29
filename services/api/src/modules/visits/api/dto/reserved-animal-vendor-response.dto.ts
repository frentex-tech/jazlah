import { ApiProperty } from '@nestjs/swagger';

/** The vendor (farm) the animal belongs to. */
export class ReservedAnimalVendorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b9c8d7e-6f5a-4b3c-9d2e-1f0a9b8c7d6e',
    description: 'The id (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'مزرعة الخير', description: 'The Arabic name.' })
  nameAr!: string;

  @ApiProperty({ example: 'Al Khair Farm', description: 'The English name.' })
  nameEn!: string;

  @ApiProperty({
    example: false,
    description:
      'Whether it is Jazlah’s own store; only its animals can link to an occasion.',
  })
  isPlatform!: boolean;
}
