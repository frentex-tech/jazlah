import { ApiProperty } from '@nestjs/swagger';

/** The product or size of an occasion's linked animal (animals.md §4.4), by id and name. */
export class OccasionAnimalRefResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
    description: 'The product or size (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'نعيمي', description: 'Its Arabic name.' })
  nameAr!: string;

  @ApiProperty({ example: 'Naimi', description: 'Its English name.' })
  nameEn!: string;
}
