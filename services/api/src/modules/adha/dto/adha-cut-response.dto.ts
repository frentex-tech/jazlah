import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A catalog cutting style, as the season form and its days show it. */
export class AdhaCutResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21',
    description: 'The cutting style’s id.',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'Its name in both languages.',
  })
  name!: LocalizedTextResponseDto;
}
