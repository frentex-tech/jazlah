import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { ListFeedCitiesUseCase } from '../../application/list-feed-cities.use-case';
import { ListPublicFeedTypesUseCase } from '../../application/list-public-feed-types.use-case';
import { FeedCitiesResponseDto } from '../dto/feed-cities-response.dto';
import { FeedTypesResponseDto } from '../dto/feed-types-response.dto';
import { toFeedTypeResponse } from '../to-feed-type-response';

/** The feed's lookups for anyone (FED-API-1, feed.md §4.1): types and cities. Public, behind the `feed` flag. */
@ApiTags(API_TAGS.publicFeed.name)
@RequireFeature('feed')
@Controller('public/feed')
export class PublicFeedLookupsController {
  constructor(
    private readonly typesUseCase: ListPublicFeedTypesUseCase,
    private readonly citiesUseCase: ListFeedCitiesUseCase,
  ) {}

  @Get('types')
  @ApiOperation({
    operationId: 'publicListFeedTypes',
    summary: 'Feed types',
    description:
      'Customer app, «سوق الأعلاف»: the type chips and filters, guests included. Hidden types are left out. FEATURE_DISABLED while the `feed` flag is off.',
  })
  @ApiOkResponse({
    type: FeedTypesResponseDto,
    description: 'The visible types.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async types(): Promise<FeedTypesResponseDto> {
    return {
      items: (await this.typesUseCase.execute()).map(toFeedTypeResponse),
    };
  }

  @Get('cities')
  @ApiOperation({
    operationId: 'publicListFeedCities',
    summary: 'Feed cities',
    description:
      'Customer app, the city filter and the post form’s city picker: the coverage cities first, then the other cities live listings and open buy requests use. Cached for 60 seconds. FEATURE_DISABLED while the `feed` flag is off.',
  })
  @ApiOkResponse({ type: FeedCitiesResponseDto, description: 'The cities.' })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async cities(): Promise<FeedCitiesResponseDto> {
    return { cities: await this.citiesUseCase.execute() };
  }
}
