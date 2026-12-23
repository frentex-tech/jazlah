import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** An occasion kind (wedding, aqiqah…), a chip of «نوع المناسبة». */
export class OccasionTypeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
    description: 'The type (UUID): `typeId` of a request.',
  })
  id!: string;

  @ApiProperty({
    example: 'aqiqah',
    description:
      'A stable code: `wedding`, `aqiqah`, `funeral`, `eid` or `other` (seeded; more may come).',
  })
  code!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The name the chip shows, e.g. «عقيقة».',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'A short line under the name, e.g. «ذبيحة المولود».',
  })
  description!: LocalizedTextResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'Its picture; null when it has none (the app shows its own icon).',
  })
  imageUrl!: string | null;
}
