import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** An option of a line by id and name: its cut, an exclusion, its cook dish. */
export class AdminOccasionNamedResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
    description: 'The option (UUID).',
  })
  id!: string;

  @ApiProperty({ type: LocalizedTextResponseDto, description: 'Its name.' })
  name!: LocalizedTextResponseDto;
}
