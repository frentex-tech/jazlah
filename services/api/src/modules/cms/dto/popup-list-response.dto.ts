import { ApiProperty } from '@nestjs/swagger';
import { PopupResponseDto } from './popup-response.dto';

/** Every pop-up, newest first. */
export class PopupListResponseDto {
  @ApiProperty({
    type: [PopupResponseDto],
    description: 'The pop-ups, newest first.',
  })
  items!: PopupResponseDto[];
}
