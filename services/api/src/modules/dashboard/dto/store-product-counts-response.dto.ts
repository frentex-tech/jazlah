import { ApiProperty } from '@nestjs/swagger';
/** Products belonging to the signed-in vendor. */
export class StoreProductCountsResponseDto {
  @ApiProperty({ example: 3, description: 'All products, including drafts.' })
  total!: number;
  @ApiProperty({
    example: 1,
    description: 'Published products visible on the public product page.',
  })
  published!: number;
}
