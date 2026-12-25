import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A feed type as a post or application shows it (feed.md §3.1). */
export class FeedTypeRefResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
    description: 'The feed type (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'alfalfa', description: 'Its stable code.' })
  code!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name, e.g. «برسيم».',
  })
  name!: LocalizedTextResponseDto;
}
