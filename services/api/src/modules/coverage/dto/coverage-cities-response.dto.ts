import { ApiProperty } from '@nestjs/swagger';

/** The cities served today, for the out-of-coverage screen (FR-LOC-03). */
export class CoverageCitiesResponseDto {
  @ApiProperty({
    type: String,
    isArray: true,
    description:
      "Every city an active coverage zone names: distinct, in the zones' oldest-first order, as written on the zone (Arabic expected).",
    example: ['مكة المكرمة', 'الطائف'],
  })
  cities!: string[];
}
