import { ApiProperty } from '@nestjs/swagger';
import { NOTIFICATION_ROUTES } from '../domain/notification-routes.constants';
import type { NotificationTarget } from '../domain/notification-target.type';
export class NotificationDataDto {
  @ApiProperty({
    description:
      'Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch. Show an unknown route as a plain message.',
    enum: NOTIFICATION_ROUTES,
    example: 'order',
  })
  route!: NotificationTarget['route'];
  @ApiProperty({
    description:
      'Order id for `order`, charity sacrifice id for `charity`; never empty. The target endpoint still enforces ownership.',
    format: 'uuid',
    example: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',
  })
  id!: string;
}
