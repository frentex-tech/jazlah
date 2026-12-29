import { ApiProperty } from '@nestjs/swagger';

/** A "without" item the animal’s product offers. */
export class AnimalExclusionItemResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a',
    description: 'The id (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'بدون رأس', description: 'The Arabic name.' })
  nameAr!: string;

  @ApiProperty({ example: 'No head', description: 'The English name.' })
  nameEn!: string;
}
