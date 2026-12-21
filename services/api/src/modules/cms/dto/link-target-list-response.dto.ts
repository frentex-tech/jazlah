import { ApiProperty } from '@nestjs/swagger';
import { LinkTargetResponseDto } from './link-target-response.dto';

/** The link picker's answer: at most 20 found by `q`, or the ones named by `ids`; not paged. */
export class LinkTargetListResponseDto {
  @ApiProperty({
    type: [LinkTargetResponseDto],
    description:
      'Newest first for products and stores, display order for categories.',
  })
  items!: LinkTargetResponseDto[];
}
