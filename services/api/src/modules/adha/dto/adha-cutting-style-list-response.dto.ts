import { ApiProperty } from '@nestjs/swagger';
import { AdhaCutResponseDto } from './adha-cut-response.dto';

/** Every active cutting style, oldest first, not paged. */
export class AdhaCuttingStyleListResponseDto {
  @ApiProperty({
    type: [AdhaCutResponseDto],
    description: 'The active cutting styles, oldest first.',
  })
  items!: AdhaCutResponseDto[];
}
