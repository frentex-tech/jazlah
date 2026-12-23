import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The size a line asks for, as it was when the request was sent. */
export class OccasionLineSizeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7',
    description: 'The size (`sizes[].id` of the product).',
  })
  id!: string;

  @ApiProperty({
    type: 'integer',
    example: 18_000,
    description: 'Its approximate weight in grams.',
  })
  approxWeightGrams!: number;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description: 'Its tag, e.g. «وسط»; null when it has none.',
  })
  tag!: LocalizedTextResponseDto | null;
}
