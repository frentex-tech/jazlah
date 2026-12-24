import { ApiProperty } from '@nestjs/swagger';
import { CookingNamedRefResponseDto } from './cooking-named-ref-response.dto';

/** One cooked line of a cooking job: a dish × quantity. */
export class CookingJobItemResponseDto {
  @ApiProperty({
    type: CookingNamedRefResponseDto,
    description: 'The dish to cook, its name as ordered.',
  })
  dish!: CookingNamedRefResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'How many of the dish.',
  })
  quantity!: number;

  @ApiProperty({
    type: 'integer',
    example: 16,
    description: 'How many people it serves: the dish’s servings × quantity.',
  })
  servings!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The customer’s note on the line; null for none.',
  })
  notes!: string | null;
}
