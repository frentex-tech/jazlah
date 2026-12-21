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
  Put,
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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { AdminBannersService } from '../admin-banners.service';
import { AdminPagesService } from '../admin-pages.service';
import { AdminPopupsService } from '../admin-popups.service';
import { CmsLinkTargets } from '../cms-link-targets.service';
import { LinkTargetListResponseDto } from '../dto/link-target-list-response.dto';
import { LinkTargetsQueryDto } from '../dto/link-targets-query.dto';
import { BannerListResponseDto } from '../dto/banner-list-response.dto';
import { BannerResponseDto } from '../dto/banner-response.dto';
import { CreateBannerDto } from '../dto/create-banner.dto';
import { CreatePopupDto } from '../dto/create-popup.dto';
import { PageListResponseDto } from '../dto/page-list-response.dto';
import { PageResponseDto } from '../dto/page-response.dto';
import { PageSlugParamDto } from '../dto/page-slug-param.dto';
import { PopupListResponseDto } from '../dto/popup-list-response.dto';
import { PopupResponseDto } from '../dto/popup-response.dto';
import { UpdateBannerDto } from '../dto/update-banner.dto';
import { UpdatePageDto } from '../dto/update-page.dto';
import { UpdatePopupDto } from '../dto/update-popup.dto';

/** Banners, pop-ups and static pages in the admin dashboard (CMS-API-1), behind the `content` flag; area `marketing`. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminCms.name)
@Controller('admin/cms')
@RequirePermission('marketing')
@RequireFeature('content')
export class AdminCmsController {
  constructor(
    private readonly banners: AdminBannersService,
    private readonly popups: AdminPopupsService,
    private readonly pages: AdminPagesService,
    private readonly linkTargets: CmsLinkTargets,
  ) {}

  @Get('link-targets')
  @ApiOperation({
    operationId: 'adminListCmsLinkTargets',
    summary: 'What a link can open',
    description:
      'Admin dashboard, the banner and pop-up link picker (QA F-3): up to 20 products, categories or stores a customer can open, whose name contains `q`; or, with `ids` (up to 50), the names of those products, categories or stores whatever their state now, for the links already saved (QA G-1). Without `ids`, only what adding a banner or pop-up accepts as `link.id`, by the same rule: published, available products of active stores in active categories (newest first), active categories (in display order), active stores (newest first).',
  })
  @ApiOkResponse({
    type: LinkTargetListResponseDto,
    description: 'The targets; empty for no match.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listLinkTargets(
    @Query() query: LinkTargetsQueryDto,
  ): Promise<LinkTargetListResponseDto> {
    return {
      items:
        query.ids === undefined
          ? await this.linkTargets.search(query.type, query.q ?? null)
          : await this.linkTargets.named(query.type, query.ids),
    };
  }

  @Get('banners')
  @ApiOperation({
    operationId: 'adminListCmsBanners',
    summary: 'The banners',
    description:
      'Admin dashboard, content › banners: every banner, lowest `sortOrder` first, with `isLive` (showing now). Times are UTC; show them in Riyadh time.',
  })
  @ApiOkResponse({ type: BannerListResponseDto, description: 'Every banner.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listBanners(): Promise<BannerListResponseDto> {
    return this.banners.list();
  }

  @Post('banners')
  @ApiOperation({
    operationId: 'adminCreateCmsBanner',
    summary: 'Add a banner',
    description:
      'Admin dashboard: two confirmed `cms.image` uploads (Arabic and English), what it opens, and when it shows (UTC; the dashboard enters Riyadh time). VALIDATION_FAILED on `link.id`/`link.url` when they do not fit `link.kind`, on `link.id` (`notFound`) for a product, category or store a customer cannot open, on `endsAt` not after `startsAt`. Audited.',
  })
  @ApiCreatedResponse({ type: BannerResponseDto, description: 'The banner.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createBanner(
    @Body() body: CreateBannerDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<BannerResponseDto> {
    return this.banners.create(body, { userId: user.userId, ip: ip ?? null });
  }

  @Patch('banners/:id')
  @ApiOperation({
    operationId: 'adminUpdateCmsBanner',
    summary: 'Change a banner',
    description:
      'Admin dashboard: only the fields sent change; null clears `link`, `startsAt` or `endsAt`. Errors as adding one, and NOT_FOUND. Audited.',
  })
  @ApiOkResponse({
    type: BannerResponseDto,
    description: 'The banner after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateBanner(
    @Param() params: IdParamDto,
    @Body() body: UpdateBannerDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<BannerResponseDto> {
    return this.banners.update(params.id, body, {
      userId: user.userId,
      ip: ip ?? null,
    });
  }

  @Delete('banners/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'adminDeleteCmsBanner',
    summary: 'Delete a banner',
    description: 'Admin dashboard: removes it at once. Audited.',
  })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  deleteBanner(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<void> {
    return this.banners.remove(params.id, {
      userId: user.userId,
      ip: ip ?? null,
    });
  }

  @Get('popups')
  @ApiOperation({
    operationId: 'adminListCmsPopups',
    summary: 'The pop-ups',
    description:
      'Admin dashboard, content › pop-ups: every pop-up, newest first, with `isLive`.',
  })
  @ApiOkResponse({ type: PopupListResponseDto, description: 'Every pop-up.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listPopups(): Promise<PopupListResponseDto> {
    return this.popups.list();
  }

  @Post('popups')
  @ApiOperation({
    operationId: 'adminCreateCmsPopup',
    summary: 'Add a pop-up',
    description:
      'Admin dashboard: text in both languages, an optional `cms.image` upload and link, how often and to whom, and when it shows. VALIDATION_FAILED as for banners. Audited.',
  })
  @ApiCreatedResponse({ type: PopupResponseDto, description: 'The pop-up.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createPopup(
    @Body() body: CreatePopupDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<PopupResponseDto> {
    return this.popups.create(body, { userId: user.userId, ip: ip ?? null });
  }

  @Patch('popups/:id')
  @ApiOperation({
    operationId: 'adminUpdateCmsPopup',
    summary: 'Change a pop-up',
    description:
      'Admin dashboard: only the fields sent change; null clears `imageId`, `link`, `startsAt` or `endsAt`. Errors as adding one, and NOT_FOUND. Audited.',
  })
  @ApiOkResponse({
    type: PopupResponseDto,
    description: 'The pop-up after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updatePopup(
    @Param() params: IdParamDto,
    @Body() body: UpdatePopupDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<PopupResponseDto> {
    return this.popups.update(params.id, body, {
      userId: user.userId,
      ip: ip ?? null,
    });
  }

  @Delete('popups/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'adminDeleteCmsPopup',
    summary: 'Delete a pop-up',
    description: 'Admin dashboard: removes it and who saw it. Audited.',
  })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  deletePopup(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<void> {
    return this.popups.remove(params.id, {
      userId: user.userId,
      ip: ip ?? null,
    });
  }

  @Get('pages')
  @ApiOperation({
    operationId: 'adminListCmsPages',
    summary: 'The static pages',
    description:
      'Admin dashboard, content › pages: the pages written so far (terms, privacy, faq, about), with their markdown and version.',
  })
  @ApiOkResponse({ type: PageListResponseDto, description: 'The pages.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listPages(): Promise<PageListResponseDto> {
    return this.pages.list();
  }

  @Put('pages/:slug')
  @ApiOperation({
    operationId: 'adminSaveCmsPage',
    summary: 'Save a static page',
    description:
      'Admin dashboard: replaces both languages; the first save is version 1, each later one adds 1. Audited.',
  })
  @ApiOkResponse({ type: PageResponseDto, description: 'The page after it.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  savePage(
    @Param() params: PageSlugParamDto,
    @Body() body: UpdatePageDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<PageResponseDto> {
    return this.pages.save(params.slug, body, {
      userId: user.userId,
      ip: ip ?? null,
    });
  }
}
