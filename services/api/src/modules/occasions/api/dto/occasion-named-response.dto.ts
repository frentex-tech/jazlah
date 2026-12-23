import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** An option of a line by id and name: its cut, a "without" item, its cook dish. */
export class OccasionNamedResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
    description: 'The option (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name, e.g. «تقطيع ثلاجة».',
  })
  name!: LocalizedTextResponseDto;
}
