import { ApiProperty } from '@nestjs/swagger';
import { PageResponseDto } from './page-response.dto';

/** The static pages written so far. */
export class PageListResponseDto {
  @ApiProperty({
    type: [PageResponseDto],
    description:
      'The pages that exist; a slug missing here has not been written.',
  })
  items!: PageResponseDto[];
}
