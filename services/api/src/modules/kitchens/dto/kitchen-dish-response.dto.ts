import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A dish a kitchen cooks. */
export class KitchenDishResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The dish (UUID).',
    example: '6d1f7c8d-0000-4000-8000-000000000001',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The dish name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({ description: 'How many people one dish serves.', example: 4 })
  servesPeople!: number;

  @ApiProperty({
    description: 'False: the dish is switched off in the catalog.',
    example: true,
  })
  isActive!: boolean;
}
