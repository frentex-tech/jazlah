import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CmsFeedService } from '../cms-feed.service';
import { PublicPopupListResponseDto } from '../dto/public-popup-list-response.dto';

/** The signed-in customer's pop-ups (CMS-API-1), behind the `content` flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.customerCms.name)
@Controller('customer/cms')
@RequireFeature('content')
export class CustomerCmsController {
  constructor(private readonly feed: CmsFeedService) {}

  @Get('popups')
  @ApiOperation({
    operationId: 'customerListCmsPopups',
    summary: 'My pop-ups',
    description:
      'Customer app, on opening, signed in: the live pop-ups for this customer, newest first: `audience` new only before their first order; a `once` pop-up they saw is left out for good, a `daily` one for the rest of the Riyadh day. Show the first, then report it with POST …/seen. FEATURE_DISABLED while `features.content` is off.',
  })
  @ApiOkResponse({
    type: PublicPopupListResponseDto,
    description: 'The pop-ups due.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  popups(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PublicPopupListResponseDto> {
    return this.feed.customerPopups(user.userId);
  }

  @Post('popups/:id/seen')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'customerMarkCmsPopupSeen',
    summary: 'I saw a pop-up',
    description:
      'Customer app: after showing a pop-up. Repeating it the same Riyadh day changes nothing. NOT_FOUND unless it is a pop-up offered to this customer (live and of their audience).',
  })
  @ApiNoContentResponse({ description: 'Recorded.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  markSeen(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.feed.markSeen(user.userId, params.id);
  }
}
