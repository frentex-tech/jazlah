import { ApiProperty } from '@nestjs/swagger';
import { AdminVisitVendorResponseDto } from './admin-visit-vendor-response.dto';

/** One page of vendors with their visit fields (§5.4). */
export class AdminVisitVendorPageResponseDto {
  @ApiProperty({
    type: [AdminVisitVendorResponseDto],
    description: 'The vendors, platform first, then by Arabic name.',
  })
  items!: AdminVisitVendorResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The cursor of the next page; null on the last page.',
  })
  nextCursor!: string | null;
}
