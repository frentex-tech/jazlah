import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The type a request is for, as a list row or detail shows it. */
export class OccasionTypeRefResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
    description: 'The type (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'aqiqah', description: 'Its stable code.' })
  code!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name, e.g. «عقيقة».',
  })
  name!: LocalizedTextResponseDto;
}
