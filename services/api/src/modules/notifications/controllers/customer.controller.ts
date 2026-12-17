import { DeviceIdParamDto } from '../dto/device-id-param.dto';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Logger,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { toPageRequest } from '@common/pagination/to-page-request';
import { DevicesService } from '../devices.service';
import { WelcomePushService } from '../welcome-push.service';
import { InboxService } from '../inbox.service';
import { RegisterDeviceDto } from '../dto/register-device.dto';
import { DeviceResponseDto } from '../dto/device-response.dto';
import { NotificationPageDto } from '../dto/notification-page.dto';
import { UnreadCountDto } from '../dto/unread-count.dto';
@ApiTags(API_TAGS.customerNotifications.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiErrorResponses(
  ...CUSTOMER_AUTH_ERRORS,
  ErrorCode.ACCOUNT_DISABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
)
@Controller('customer')
export class CustomerNotificationsController {
  private readonly logger = new Logger(CustomerNotificationsController.name);
  constructor(
    private readonly devices: DevicesService,
    private readonly inbox: InboxService,
    private readonly welcome: WelcomePushService,
  ) {}
  @Post('devices')
  @ApiOperation({
    operationId: 'customerRegisterDevice',
    summary: 'Register my push device',
    description:
      'Upsert by token. A token previously registered to another account moves to this account. Returns an opaque device id, never the token. Re-register after token refresh and remove on logout.',
  })
  @ApiCreatedResponse({
    type: DeviceResponseDto,
    description: 'Registered device without its token.',
  })
  async register(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: RegisterDeviceDto,
  ): Promise<DeviceResponseDto> {
    const device = await this.devices.register(user.userId, body);
    void this.welcome
      .onDeviceRegistered(user.userId, body.fcmToken)
      .catch((error: unknown) =>
        this.logger.warn({ err: error }, 'welcome push failed'),
      );
    return device;
  }
  @Delete('devices/:deviceId')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'customerUnregisterDevice',
    summary: 'Remove my push device',
    description:
      'Owner scoped. Unknown or another customer’s device returns NOT_FOUND. The path contains an opaque device id, never a token.',
  })
  @ApiNoContentResponse({ description: 'Operation completed.' })
  unregister(
    @CurrentUser() user: AuthenticatedUser,
    @Param() param: DeviceIdParamDto,
  ): Promise<void> {
    return this.devices.unregister(user.userId, param.deviceId);
  }
  @Get('notifications')
  @ApiOperation({
    operationId: 'customerListNotifications',
    summary: 'Read my notification inbox',
    description:
      'Newest first, cursor paging. Both languages and allowlisted order deep-link data are returned. Entries older than 180 days are purged by workers.',
  })
  @ApiOkResponse({
    type: NotificationPageDto,
    description: 'One page of the customer inbox.',
  })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<NotificationPageDto> {
    return this.inbox.list(user.userId, toPageRequest(query));
  }
  @Get('notifications/unread-count')
  @ApiOperation({
    operationId: 'customerUnreadNotificationCount',
    summary: 'Count my unread notifications',
    description: 'Only the authenticated customer’s unread inbox rows.',
  })
  @ApiOkResponse({ type: UnreadCountDto, description: 'Current unread count.' })
  count(@CurrentUser() user: AuthenticatedUser): Promise<UnreadCountDto> {
    return this.inbox.unreadCount(user.userId);
  }
  @Post('notifications/read-all')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'customerReadAllNotifications',
    summary: 'Mark my inbox read',
    description:
      'Idempotently marks currently unread rows. Concurrently arriving notifications may remain unread.',
  })
  @ApiNoContentResponse({ description: 'Operation completed.' })
  readAll(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.inbox.read(user.userId);
  }
  @Post('notifications/:id/read')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'customerReadNotification',
    summary: 'Mark my notification read',
    description:
      'Idempotent. Unknown or another customer’s notification returns NOT_FOUND.',
  })
  @ApiNoContentResponse({ description: 'Operation completed.' })
  read(
    @CurrentUser() user: AuthenticatedUser,
    @Param() param: IdParamDto,
  ): Promise<void> {
    return this.inbox.read(user.userId, param.id);
  }
}
