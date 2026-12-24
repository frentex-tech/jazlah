import { ApiProperty } from '@nestjs/swagger';
import { KitchenUserResponseDto } from './kitchen-user-response.dto';

/** Every user of a kitchen, earliest invited first; not paged. */
export class KitchenUserListResponseDto {
  @ApiProperty({
    type: [KitchenUserResponseDto],
    description: 'The users, active or not, earliest invited first.',
  })
  items!: KitchenUserResponseDto[];
}
