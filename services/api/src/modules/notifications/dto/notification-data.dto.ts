import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationLinkDto } from './notification-link.dto';
import { NOTIFICATION_ROUTES } from '../domain/notification-routes.constants';
import type { NotificationTarget } from '../domain/notification-target.type';
export class NotificationDataDto {
  @ApiProperty({
    description:
      'Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` the seller’s own feed listing (My listings), `feed_buy_request` the customer’s own feed buy request (My requests). Show an unknown route as a plain message.',
    enum: NOTIFICATION_ROUTES,
    example: 'order',
  })
  route!: NotificationTarget['route'];
  @ApiProperty({
    description:
      'Order id for `order`, charity sacrifice id for `charity`, campaign id for `campaign`, occasion request id for `occasion`, feed listing id for `feed_listing`, feed buy request id for `feed_buy_request`; never empty. The target endpoint still enforces ownership.',
    format: 'uuid',
    example: 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',
  })
  id!: string;
  @ApiPropertyOptional({
    type: NotificationLinkDto,
    description:
      'Only with `campaign`, when it has a deep link; push sends it as `linkKind` and `linkId`.',
  })
  link?: NotificationLinkDto;
}
