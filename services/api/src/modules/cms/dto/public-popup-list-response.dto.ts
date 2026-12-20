import { ApiProperty } from '@nestjs/swagger';
import { PublicPopupResponseDto } from './public-popup-response.dto';

/** The pop-ups to show now, newest first. */
export class PublicPopupListResponseDto {
  @ApiProperty({
    type: [PublicPopupResponseDto],
    description: 'Show the first; empty: none.',
  })
  items!: PublicPopupResponseDto[];
}
