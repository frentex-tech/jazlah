import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { AdhaSeasonService } from '../adha-season.service';
import { PublicAdhaSeasonResponseDto } from '../dto/public-adha-season-response.dto';

/** The active Eid al-Adha season for everyone (ADH-API-1 #131), behind the `adha` flag. */
@ApiTags(API_TAGS.publicAdha.name)
@Controller('public/adha-season')
@RequireFeature('adha')
export class PublicAdhaController {
  constructor(private readonly season: AdhaSeasonService) {}

  @Get()
  @ApiOperation({
    operationId: 'publicGetAdhaSeason',
    summary: 'The Eid al-Adha season',
    description:
      'Customer app: the active season, its booking `phase` and days with their slots (no capacity: it is per vendor). Read from the database on each request (cache it at most 60 s). No sign-in needed. NOT_FOUND with no active season and FEATURE_DISABLED while `features.adha` is off: hide the seasonal UI.',
  })
  @ApiOkResponse({
    type: PublicAdhaSeasonResponseDto,
    description: 'The active season.',
  })
  @ApiErrorResponses(
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  get(): Promise<PublicAdhaSeasonResponseDto> {
    return this.season.public();
  }
}
