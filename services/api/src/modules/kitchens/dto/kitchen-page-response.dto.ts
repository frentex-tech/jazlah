import { ApiProperty } from '@nestjs/swagger';
import { KitchenResponseDto } from './kitchen-response.dto';

/** One page of kitchens, by Arabic name. */
export class KitchenPageResponseDto {
  @ApiProperty({
    type: [KitchenResponseDto],
    description: 'The kitchens of this page, by Arabic name; empty when none.',
  })
  items!: KitchenResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Send as `cursor` for the next page; null on the last page.',
    example: null,
  })
  nextCursor!: string | null;
}
