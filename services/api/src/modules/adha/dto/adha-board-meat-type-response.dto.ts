import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The carcasses booked in a slot for one meat type. */
export class AdhaBoardMeatTypeResponseDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '11111111-1111-4111-8111-111111111111',
    description:
      'The catalog meat type (UUID); null for products that name none («غير محدد» / "Unspecified").',
  })
  meatTypeId!: string | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name in both languages.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 52,
    description: 'Carcasses booked.',
  })
  count!: number;
}
