import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CmsFeedService } from '../cms-feed.service';
import { PageResponseDto } from '../dto/page-response.dto';
import { PageSlugParamDto } from '../dto/page-slug-param.dto';
import { PublicBannerListResponseDto } from '../dto/public-banner-list-response.dto';
import { PublicPopupListResponseDto } from '../dto/public-popup-list-response.dto';

/** The live banners and pop-ups and the static pages for everyone (CMS-API-1), behind the `content` flag. */
@ApiTags(API_TAGS.publicCms.name)
@Controller('public')
@RequireFeature('content')
export class PublicCmsController {
  constructor(private readonly feed: CmsFeedService) {}

  @Get('cms/banners')
  @ApiOperation({
    operationId: 'publicListCmsBanners',
    summary: 'The home banners',
    description:
      'Customer app, home screen: the banners showing now (switched on and within their dates), in order; show `imageArUrl` or `imageEnUrl` by language. A scheduled banner appears and disappears on its time; nothing is cached. No sign-in needed. FEATURE_DISABLED while `features.content` is off: hide the banner row.',
  })
  @ApiOkResponse({
    type: PublicBannerListResponseDto,
    description: 'The live banners.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  banners(): Promise<PublicBannerListResponseDto> {
    return this.feed.banners();
  }

  @Get('cms/popups')
  @ApiOperation({
    operationId: 'publicListCmsPopups',
    summary: 'The pop-ups, for a guest',
    description:
      'Customer app, on opening, signed out: every live pop-up, newest first (a guest counts as a new customer). The app keeps on the device which it showed and when, per `frequency`. Signed in: GET /v1/customer/cms/popups. FEATURE_DISABLED while `features.content` is off.',
  })
  @ApiOkResponse({
    type: PublicPopupListResponseDto,
    description: 'The live pop-ups.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  popups(): Promise<PublicPopupListResponseDto> {
    return this.feed.guestPopups();
  }

  @Get('pages/:slug')
  @ApiOperation({
    operationId: 'publicGetCmsPage',
    summary: 'A static page',
    description:
      'Customer app, settings › terms, privacy, FAQ, about: the page’s markdown in both languages. NOT_FOUND until the admin writes it, and FEATURE_DISABLED while `features.content` is off: show the text bundled with the app.',
  })
  @ApiOkResponse({ type: PageResponseDto, description: 'The page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  page(@Param() params: PageSlugParamDto): Promise<PageResponseDto> {
    return this.feed.page(params.slug);
  }
}
