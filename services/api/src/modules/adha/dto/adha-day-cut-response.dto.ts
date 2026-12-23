import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A cut the vendor's Adha products offer, and whether this day allows it. */
export class AdhaDayCutResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21',
    description: 'The catalog cutting style (UUID).',
  })
  cutId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name in both languages.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    example: true,
    description: 'Whether the day allows it (its `allowedCutIds` hold it).',
  })
  available!: boolean;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'Why not, to show under the cut: «هذا التقطيع غير متاح في هذا اليوم» / "This cut is not available on this day"; null when available.',
  })
  unavailableReason!: LocalizedTextResponseDto | null;
}
