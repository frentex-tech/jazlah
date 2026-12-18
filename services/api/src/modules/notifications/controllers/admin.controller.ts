import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { CampaignAudienceResponseDto } from '../dto/campaign-audience-response.dto';
import { CampaignPageResponseDto } from '../dto/campaign-page-response.dto';
import { CampaignResponseDto } from '../dto/campaign-response.dto';
import { CreateCampaignDto } from '../dto/create-campaign.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { PreviewCampaignAudienceDto } from '../dto/preview-campaign-audience.dto';

/**
 * Marketing push campaigns (NOT-API-1). Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('marketing')
export class AdminCampaignsController {
  @Get('campaigns')
  @ApiTags(API_TAGS.adminCampaigns.name)
  @ApiOperation({
    operationId: 'adminListCampaigns',
    summary: 'Campaigns',
    description:
      'Admin dashboard, campaigns page: newest first. FEATURE_DISABLED while `features.campaigns` is off. Until NOT-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: CampaignPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listCampaigns(
    @Query() query: PageQueryDto,
  ): Promise<CampaignPageResponseDto> {
    return notImplemented('NOT-API-1', query);
  }

  @Post('campaigns')
  @ApiTags(API_TAGS.adminCampaigns.name)
  @ApiOperation({
    operationId: 'adminCreateCampaign',
    summary: 'Send or schedule a campaign',
    description:
      'Admin dashboard: sends now or at `scheduledAt` through push, only to customers who accept marketing, never to App Review accounts. Audited. FEATURE_DISABLED while `features.campaigns` is off. Until NOT-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiCreatedResponse({
    type: CampaignResponseDto,
    description: 'The campaign.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createCampaign(
    @Body() body: CreateCampaignDto,
  ): Promise<CampaignResponseDto> {
    return notImplemented('NOT-API-1', body);
  }

  @Post('campaigns/audience-preview')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminCampaigns.name)
  @ApiOperation({
    operationId: 'adminPreviewCampaignAudience',
    summary: 'Count a segment',
    description:
      'Admin dashboard, campaign form: how many customers the segment reaches now. FEATURE_DISABLED while `features.campaigns` is off. Until NOT-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CampaignAudienceResponseDto,
    description: 'The count.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  previewCampaignAudience(
    @Body() body: PreviewCampaignAudienceDto,
  ): Promise<CampaignAudienceResponseDto> {
    return notImplemented('NOT-API-1', body);
  }

  @Get('campaigns/:id')
  @ApiTags(API_TAGS.adminCampaigns.name)
  @ApiOperation({
    operationId: 'adminGetCampaign',
    summary: 'A campaign',
    description:
      'Admin dashboard, campaign detail. FEATURE_DISABLED while `features.campaigns` is off. Until NOT-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: CampaignResponseDto, description: 'The campaign.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getCampaign(@Param() params: IdParamDto): Promise<CampaignResponseDto> {
    return notImplemented('NOT-API-1', params);
  }

  @Post('campaigns/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminCampaigns.name)
  @ApiOperation({
    operationId: 'adminCancelCampaign',
    summary: 'Cancel a scheduled campaign',
    description:
      'Admin dashboard. CAMPAIGN_NOT_CANCELLABLE once sending has started. Audited. FEATURE_DISABLED while `features.campaigns` is off. Until NOT-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CampaignResponseDto,
    description: 'The campaign after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CAMPAIGN_NOT_CANCELLABLE,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  cancelCampaign(@Param() params: IdParamDto): Promise<CampaignResponseDto> {
    return notImplemented('NOT-API-1', params);
  }
}
