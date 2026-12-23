import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A coverage zone a kitchen serves. */
export class KitchenZoneResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The coverage zone (UUID).',
    example: '5a6b7c8d-0000-4000-8000-000000000001',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The zone name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;
}
