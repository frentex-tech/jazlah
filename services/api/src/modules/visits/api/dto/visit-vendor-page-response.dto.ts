import { ApiProperty } from '@nestjs/swagger';
import { VisitVendorResponseDto } from './visit-vendor-response.dto';

/** One page of vendors offering visits (§5.1). */
export class VisitVendorPageResponseDto {
  @ApiProperty({
    type: [VisitVendorResponseDto],
    description: 'The vendors, platform first, then by Arabic name.',
  })
  items!: VisitVendorResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The cursor of the next page; null on the last page.',
  })
  nextCursor!: string | null;
}
