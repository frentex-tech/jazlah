import { ApiProperty } from '@nestjs/swagger';
import { DishResponseDto } from './dish-response.dto';

/** One page of dishes, by Arabic name. */
export class DishPageResponseDto {
  @ApiProperty({
    type: [DishResponseDto],
    description:
      'The dishes of this page, by Arabic name; empty when none match.',
  })
  items!: DishResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Send as `cursor` for the next page; null on the last page.',
    example: null,
  })
  nextCursor!: string | null;
}
