import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { AdhaAvailabilityService } from '../adha-availability.service';
import { AdhaSeasonService } from '../adha-season.service';
import { PublicAdhaDaysQueryDto } from '../dto/public-adha-days-query.dto';
import { PublicAdhaVendorDaysResponseDto } from '../dto/public-adha-vendor-days-response.dto';
import { PublicAdhaSeasonResponseDto } from '../dto/public-adha-season-response.dto';

/** The active Eid al-Adha season for everyone (ADH-API-1 #131), behind the `adha` flag. */
@ApiTags(API_TAGS.publicAdha.name)
@Controller('public/adha-season')
@RequireFeature('adha')
export class PublicAdhaController {
  constructor(
    private readonly season: AdhaSeasonService,
    private readonly availability: AdhaAvailabilityService,
  ) {}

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

  @Get('days')
  @ApiOperation({
    operationId: 'publicListAdhaVendorDays',
    summary: 'A vendor’s Eid al-Adha days',
    description:
      'Customer app and website, the Adha product page’s day picker, before anything is in the cart: each season day for `vendorId` with its slots’ capacity and `remaining` carcasses (live, not cached; the reservation when placing has the final word), whether it can be booked (not when full, `phase` `closed` or past `cutoffs.adha`), and the cuts the vendor’s visible Adha products offer (only `productId`’s when sent) with whether the day allows each. No sign-in needed. NOT_FOUND with no active season, a vendor not active, or a `productId` not among its visible Adha products (none is while `phase` is `closed`: without `productId` the days then answer, all unavailable, with no cuts); FEATURE_DISABLED while `features.adha` is off.',
  })
  @ApiOkResponse({
    type: PublicAdhaVendorDaysResponseDto,
    description: 'The vendor’s season days.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ErrorCode.TRANSACTION_CONFLICT,
  )
  days(
    @Query() query: PublicAdhaDaysQueryDto,
  ): Promise<PublicAdhaVendorDaysResponseDto> {
    return this.availability.days(query.vendorId, query.productId);
  }
}
