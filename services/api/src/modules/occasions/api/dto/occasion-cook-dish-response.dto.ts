import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A line's cook dish (#126) with its extra per animal; the line's `cookExtraHalalas` is it × quantity. */
export class OccasionCookDishResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'd4e5f607-1829-4a3b-8c4d-5e6f708192a3',
    description: 'The dish (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name, e.g. «مندي».',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 25_000,
    description: 'The cooking extra per animal, halalas, VAT included.',
  })
  extraHalalas!: number;
}
