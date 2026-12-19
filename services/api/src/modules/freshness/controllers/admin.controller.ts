import { Body, Controller, Param, Put } from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { FreshnessService } from '../freshness.service';
import { PutFreshnessDto } from '../dto/put-freshness.dto';
import { FreshnessResponseDto } from '../dto/freshness-response.dto';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';

@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminOrders.name)
@ApiErrorResponses(
  ...ADMIN_AUTH_ERRORS,
  ErrorCode.PERMISSION_DENIED,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.BAD_REQUEST,
  ErrorCode.NOT_FOUND,
  ErrorCode.ORDER_TRANSITION_NOT_ALLOWED,
  ErrorCode.CONFLICT,
  ErrorCode.SLAUGHTER_TIME_INVALID,
  ErrorCode.MEDIA_NOT_FOUND,
  ErrorCode.MEDIA_NOT_READY,
  ErrorCode.MEDIA_CONTENT_TYPE_NOT_ALLOWED,
  ErrorCode.MEDIA_UPLOAD_REJECTED,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@Controller('admin/orders')
@RequirePermission('orders')
export class AdminFreshnessController {
  constructor(private readonly freshness: FreshnessService) {}
  @Put(':id/freshness')
  @ApiOperation({
    operationId: 'adminPutOrderFreshness',
    summary: 'Replace freshness proof',
    description:
      'Preparing/ready orders only. Vendor records are scoped to the authenticated organisation; admin operations are restricted to Jazlah platform-vendor orders. Slaughter time must match the preparation record. Proof is optional; files must be confirmed, private and owned by this uploader.',
  })
  @ApiOkResponse({
    type: FreshnessResponseDto,
    description:
      'The saved freshness proof with short-lived private download links.',
  })
  execute(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: PutFreshnessDto,
  ): Promise<FreshnessResponseDto> {
    return this.freshness.save(params.id, body, {
      type: 'admin',
      id: user.userId,
    });
  }
}
