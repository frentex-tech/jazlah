import { ApiProperty } from '@nestjs/swagger';
import { AdminFeedTypeResponseDto } from './admin-feed-type-response.dto';

/** The feed types for the admin (not paged: a bounded lookup). */
export class AdminFeedTypesResponseDto {
  @ApiProperty({
    type: [AdminFeedTypeResponseDto],
    description: 'By `sortOrder`, then the Arabic name.',
  })
  items!: AdminFeedTypeResponseDto[];
}
