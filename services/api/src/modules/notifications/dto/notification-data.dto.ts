import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationLinkDto } from './notification-link.dto';
import { NOTIFICATION_ROUTES } from '../domain/notification-routes.constants';
import type { NotificationTarget } from '../domain/notification-target.type';
export class NotificationDataDto {
  @ApiProperty({
    description:
      'Allowlisted route key: `order` opens the authenticated order detail, `charity` one Sahm Al-Khair batch, `campaign` a marketing message (its `link`, if any), `occasion` the customer’s occasion request detail, `feed_listing` a feed listing, `feed_buy_request` a feed buy request, `feed_seller` the feed seller application, `feed` the feed home, `visit` the customer’s visit booking detail. Show an unknown route as a plain message.',
    enum: NOTIFICATION_ROUTES,
    example: 'order',
  })
  route!: NotificationTarget['route'];
  @ApiProperty({
    description:
      'Order id for `order`, charity sacrifice id for `charity`, campaign id for `campaign`, occasion request id for `occasion`, listing id for `feed_listing`, buy request id for `feed_buy_request`, application id for `feed_seller`, the recipient’s own user id for `feed`, visit booking id for `visit`; never empty. The target endpoint still enforces ownership.',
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
  @ApiPropertyOptional({
    format: 'uuid',
    example: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    description:
      'Only with `feed_buy_request`, when a seller responded: the conversation to open (#998); push sends it as `conversationId`. Absent on older notices or once the conversation is gone: open the request.',
  })
  conversationId?: string;
}
