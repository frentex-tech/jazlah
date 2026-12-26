import { ApiProperty } from '@nestjs/swagger';
import { AdminSellerApplicationResponseDto } from './admin-seller-application-response.dto';

/** One page of seller applications. */
export class AdminSellerApplicationPageResponseDto {
  @ApiProperty({
    type: [AdminSellerApplicationResponseDto],
    description: 'The applications on this page.',
  })
  items!: AdminSellerApplicationResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJrIjoiMDAxIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
