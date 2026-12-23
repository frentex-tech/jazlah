import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The size of a line as it was when the request was made. */
export class AdminOccasionLineSizeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0f1a2b3c-4d5e-4f60-8172-8394a5b6c7d8',
    description: 'The size (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: 'integer',
    example: 25000,
    description: 'About how heavy, in grams.',
  })
  approxWeightGrams!: number;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description: 'Its tag (كبير); null when it has none.',
  })
  tag!: LocalizedTextResponseDto | null;
}
