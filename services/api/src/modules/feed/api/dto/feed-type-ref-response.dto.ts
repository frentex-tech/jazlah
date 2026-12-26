import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A feed type as a listing, request or application names it (feed.md §3.2, §3.8). */
export class FeedTypeRefResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
    description: 'The type (UUID): a `typeId` filter or field.',
  })
  id!: string;

  @ApiProperty({
    example: 'alfalfa',
    description: 'A stable code, `[a-z0-9-]`; never changes.',
  })
  code!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The name, e.g. «برسيم».',
  })
  name!: LocalizedTextResponseDto;
}
