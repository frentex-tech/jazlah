import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A dish, kitchen or coverage zone a cooking job names: its id and name. */
export class CookingNamedRefResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The dish, kitchen or zone (UUID).',
    example: '6d1f7c8d-0000-4000-8000-000000000001',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;
}
