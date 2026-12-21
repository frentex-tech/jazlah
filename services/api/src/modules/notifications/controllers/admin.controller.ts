import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CancelCampaignUseCase } from '../application/cancel-campaign.use-case';
import { CreateCampaignUseCase } from '../application/create-campaign.use-case';
import { DeleteCampaignUseCase } from '../application/delete-campaign.use-case';
import { GetCampaignUseCase } from '../application/get-campaign.use-case';
import { ListCampaignsUseCase } from '../application/list-campaigns.use-case';
import { PreviewCampaignAudienceUseCase } from '../application/preview-campaign-audience.use-case';
import { SendCampaignUseCase } from '../application/send-campaign.use-case';
import { UpdateCampaignUseCase } from '../application/update-campaign.use-case';
import { CampaignAudienceResponseDto } from '../dto/campaign-audience-response.dto';
import { CampaignPageResponseDto } from '../dto/campaign-page-response.dto';
import { CampaignResponseDto } from '../dto/campaign-response.dto';
import { CreateCampaignDto } from '../dto/create-campaign.dto';
import { PreviewCampaignAudienceDto } from '../dto/preview-campaign-audience.dto';
import { SendCampaignDto } from '../dto/send-campaign.dto';
import { UpdateCampaignDto } from '../dto/update-campaign.dto';
import { toCampaignChanges } from './to-campaign-changes';
import { toCampaignResponse } from './to-campaign-response';
import { toCampaignSegment } from './to-campaign-segment';

const CAMPAIGN_ERRORS = [
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...ADMIN_AUTH_ERRORS,
] as const;

/**
 * Marketing push campaigns (NOT-API-1): drafts, sending now or later, cancelling, the
 * audience count and each campaign's reach. Push only, to customers who accept
 * marketing, never App Review accounts, at most one campaign per customer per Riyadh
 * day, never in the quiet hours (23:00–09:00). FEATURE_DISABLED while
 * `features.campaigns` is off.
 */
@ApiTags(API_TAGS.adminCampaigns.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('campaigns')
@Controller('admin')
@RequirePermission('marketing')
export class AdminCampaignsController {
  constructor(
    private readonly listUseCase: ListCampaignsUseCase,
    private readonly getUseCase: GetCampaignUseCase,
    private readonly createUseCase: CreateCampaignUseCase,
    private readonly updateUseCase: UpdateCampaignUseCase,
    private readonly deleteUseCase: DeleteCampaignUseCase,
    private readonly sendUseCase: SendCampaignUseCase,
    private readonly cancelUseCase: CancelCampaignUseCase,
    private readonly previewUseCase: PreviewCampaignAudienceUseCase,
  ) {}

  @Get('campaigns')
  @ApiOperation({
    operationId: 'adminListCampaigns',
    summary: 'Campaigns',
    description:
      'Admin dashboard, campaigns page: newest first, each with its reach.',
  })
  @ApiOkResponse({ type: CampaignPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(ErrorCode.VALIDATION_FAILED, ...CAMPAIGN_ERRORS)
  async listCampaigns(
    @Query() query: PageQueryDto,
  ): Promise<CampaignPageResponseDto> {
    const page = await this.listUseCase.execute(toPageRequest(query));
    return {
      items: page.items.map(toCampaignResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Post('campaigns')
  @ApiOperation({
    operationId: 'adminCreateCampaign',
    summary: 'Write a campaign draft',
    description:
      'Admin dashboard: a draft, sent only by `POST /admin/campaigns/{id}/send`. Audited.',
  })
  @ApiCreatedResponse({ type: CampaignResponseDto, description: 'The draft.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CAMPAIGN_ERRORS,
  )
  async createCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateCampaignDto,
    @Ip() ip: string,
  ): Promise<CampaignResponseDto> {
    const campaign = await this.createUseCase.execute(
      user.userId,
      {
        titleAr: body.titleAr,
        titleEn: body.titleEn,
        bodyAr: body.bodyAr,
        bodyEn: body.bodyEn,
        segment: toCampaignSegment(body.segment),
        link: body.link == null ? null : { ...body.link },
      },
      ip,
    );
    return toCampaignResponse(await this.getUseCase.execute(campaign.id));
  }

  @Post('campaigns/audience-preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminPreviewCampaignAudience',
    summary: 'Count a segment',
    description:
      'Admin dashboard, campaign form: how many customers the segment reaches now (before the one-a-day cap).',
  })
  @ApiOkResponse({
    type: CampaignAudienceResponseDto,
    description: 'The count.',
  })
  @ApiErrorResponses(ErrorCode.VALIDATION_FAILED, ...CAMPAIGN_ERRORS)
  async previewCampaignAudience(
    @Body() body: PreviewCampaignAudienceDto,
  ): Promise<CampaignAudienceResponseDto> {
    return {
      count: await this.previewUseCase.execute(toCampaignSegment(body.segment)),
    };
  }

  @Get('campaigns/:id')
  @ApiOperation({
    operationId: 'adminGetCampaign',
    summary: 'A campaign',
    description: 'Admin dashboard, campaign detail with its reach.',
  })
  @ApiOkResponse({ type: CampaignResponseDto, description: 'The campaign.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ...CAMPAIGN_ERRORS,
  )
  async getCampaign(@Param() params: IdParamDto): Promise<CampaignResponseDto> {
    return toCampaignResponse(await this.getUseCase.execute(params.id));
  }

  @Patch('campaigns/:id')
  @ApiOperation({
    operationId: 'adminUpdateCampaign',
    summary: 'Change a draft',
    description:
      'Admin dashboard: only the fields sent change. CAMPAIGN_NOT_EDITABLE once scheduled, CAMPAIGN_ALREADY_SENT once sending or sent, CAMPAIGN_CANCELLED once cancelled. Audited.',
  })
  @ApiOkResponse({
    type: CampaignResponseDto,
    description: 'The draft after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CAMPAIGN_NOT_EDITABLE,
    ErrorCode.CAMPAIGN_ALREADY_SENT,
    ErrorCode.CAMPAIGN_CANCELLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CAMPAIGN_ERRORS,
  )
  async updateCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateCampaignDto,
    @Ip() ip: string,
  ): Promise<CampaignResponseDto> {
    const campaign = await this.updateUseCase.execute(
      user.userId,
      params.id,
      toCampaignChanges(body),
      ip,
    );
    return toCampaignResponse(await this.getUseCase.execute(campaign.id));
  }

  @Delete('campaigns/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'adminDeleteCampaign',
    summary: 'Delete a draft',
    description:
      'Admin dashboard. CAMPAIGN_NOT_EDITABLE once scheduled (cancel it instead), CAMPAIGN_ALREADY_SENT once sending or sent, CAMPAIGN_CANCELLED once cancelled. Audited.',
  })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CAMPAIGN_NOT_EDITABLE,
    ErrorCode.CAMPAIGN_ALREADY_SENT,
    ErrorCode.CAMPAIGN_CANCELLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CAMPAIGN_ERRORS,
  )
  async deleteCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Ip() ip: string,
  ): Promise<void> {
    await this.deleteUseCase.execute(user.userId, params.id, ip);
  }

  @Post('campaigns/:id/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminSendCampaign',
    summary: 'Send or schedule a draft',
    description:
      'Admin dashboard: now or at `scheduledAt`, moved out of the quiet hours (23:00–09:00 Riyadh) to 09:00:00. The audience is taken when sending starts. VALIDATION_FAILED on `scheduledAt` (`inFuture`); unless a draft: CAMPAIGN_NOT_EDITABLE (scheduled), CAMPAIGN_ALREADY_SENT (sending or sent), CAMPAIGN_CANCELLED. Audited.',
  })
  @ApiOkResponse({
    type: CampaignResponseDto,
    description: 'The campaign, scheduled.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CAMPAIGN_NOT_EDITABLE,
    ErrorCode.CAMPAIGN_ALREADY_SENT,
    ErrorCode.CAMPAIGN_CANCELLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CAMPAIGN_ERRORS,
  )
  async sendCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: SendCampaignDto,
    @Ip() ip: string,
  ): Promise<CampaignResponseDto> {
    const campaign = await this.sendUseCase.execute(
      user.userId,
      params.id,
      body.scheduledAt === undefined ? null : new Date(body.scheduledAt),
      ip,
    );
    return toCampaignResponse(await this.getUseCase.execute(campaign.id));
  }

  @Post('campaigns/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminCancelCampaign',
    summary: 'Cancel a scheduled campaign',
    description:
      'Admin dashboard. Only a scheduled campaign: CAMPAIGN_NOT_CANCELLABLE for a draft (delete it), CAMPAIGN_ALREADY_SENT once sending or sent, CAMPAIGN_CANCELLED when already cancelled. Audited.',
  })
  @ApiOkResponse({
    type: CampaignResponseDto,
    description: 'The campaign after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CAMPAIGN_NOT_CANCELLABLE,
    ErrorCode.CAMPAIGN_ALREADY_SENT,
    ErrorCode.CAMPAIGN_CANCELLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CAMPAIGN_ERRORS,
  )
  async cancelCampaign(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Ip() ip: string,
  ): Promise<CampaignResponseDto> {
    await this.cancelUseCase.execute(user.userId, params.id, ip);
    return toCampaignResponse(await this.getUseCase.execute(params.id));
  }
}
