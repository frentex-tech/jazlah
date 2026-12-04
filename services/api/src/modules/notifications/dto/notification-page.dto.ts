import { ApiProperty } from '@nestjs/swagger';
import { NotificationResponseDto } from './notification-response.dto';
export class NotificationPageDto {
  @ApiProperty({
    description: 'This page of the customer inbox, newest first.',
    type: [NotificationResponseDto],
  })
  items!: NotificationResponseDto[];
  @ApiProperty({
    description: 'Opaque next-page cursor; null on the last page.',
    type: String,
    nullable: true,
    example: null,
  })
  nextCursor!: string | null;
}
