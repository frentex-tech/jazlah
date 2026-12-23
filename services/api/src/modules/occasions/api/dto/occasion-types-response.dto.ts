import { ApiProperty } from '@nestjs/swagger';
import { OccasionTypeResponseDto } from './occasion-type-response.dto';

/** Every occasion type, in display order; empty is valid («لا توجد مناسبات متاحة»). */
export class OccasionTypesResponseDto {
  @ApiProperty({
    type: [OccasionTypeResponseDto],
    description: 'The types, in display order.',
  })
  items!: OccasionTypeResponseDto[];
}
