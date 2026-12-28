import { ApiProperty } from '@nestjs/swagger';

/** An animal's size, or a size a carcass product offers. */
export class ReservedAnimalSizeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9e8d7c6b-5a4f-4e3d-8c1b-0a9f8e7d6c5b',
    description: 'The id (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'جذع', description: 'The Arabic name.' })
  nameAr!: string;

  @ApiProperty({ example: 'Jadha', description: 'The English name.' })
  nameEn!: string;
}
