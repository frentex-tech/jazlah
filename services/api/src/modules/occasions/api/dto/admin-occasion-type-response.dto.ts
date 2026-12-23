import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The occasion type of a request, as the admin pages show it. */
export class AdminOccasionTypeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
    description: 'The type (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'wedding', description: 'The type’s stable code.' })
  code!: string;

  @ApiProperty({ type: LocalizedTextResponseDto, description: 'Its name.' })
  name!: LocalizedTextResponseDto;
}
