import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { RequireFeature } from '@modules/settings';
import { GetPublicVisitSlotsUseCase } from '../../application/get-public-visit-slots.use-case';
import { ListPublicVisitVendorsUseCase } from '../../application/list-public-visit-vendors.use-case';
import { PublicVisitSlotsQueryDto } from '../dto/public-visit-slots-query.dto';
import { PublicVisitSlotsResponseDto } from '../dto/public-visit-slots-response.dto';
import { VisitVendorPageResponseDto } from '../dto/visit-vendor-page-response.dto';
import { toPublicVisitSlotsResponse } from '../to-public-visit-slots-response';
import { toVisitVendorResponse } from '../to-visit-vendor-response';

/** Farm visits for anyone (VIS-API-1, visits.md §5.1): who offers them and their slots. Behind the `visits` flag. */
@ApiTags(API_TAGS.publicVisits.name)
@RequireFeature('visits')
@Controller('public')
export class PublicVisitsController {
  constructor(
    private readonly listVendorsUseCase: ListPublicVisitVendorsUseCase,
    private readonly slotsUseCase: GetPublicVisitSlotsUseCase,
  ) {}

  @Get('visit-vendors')
  @ApiOperation({
    operationId: 'publicListVisitVendors',
    summary: 'Vendors offering farm visits',
    description:
      'Customer app, Services → «زيارات المزارع»: the stores offering visits now, the platform store first, then by Arabic name. FEATURE_DISABLED while the `visits` flag is off.',
  })
  @ApiOkResponse({
    type: VisitVendorPageResponseDto,
    description: 'One page of vendors.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async listVendors(
    @Query() query: PageQueryDto,
  ): Promise<VisitVendorPageResponseDto> {
    const page = await this.listVendorsUseCase.execute(toPageRequest(query));
    return {
      items: page.items.flatMap(toVisitVendorResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('vendors/:id/visit-slots')
  @ApiOperation({
    operationId: 'publicGetVisitSlots',
    summary: 'A vendor’s visit slots',
    description:
      'Customer app, «احجز زيارة»: the bookable days from `from` (today by default) to `to` (`from` + 13 by default, at most 31 days), within the booking horizon, each slot with its seats left; slots starting within the lead time are left out. A closed day has no slots; an open day whose slots are all unavailable shows «اليوم مكتمل». NOT_FOUND alike for an unknown, suspended or not offered vendor; FEATURE_DISABLED while the `visits` flag is off.',
  })
  @ApiOkResponse({
    type: PublicVisitSlotsResponseDto,
    description: 'The vendor’s fee and days.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async slots(
    @Param() params: IdParamDto,
    @Query() query: PublicVisitSlotsQueryDto,
  ): Promise<PublicVisitSlotsResponseDto> {
    return toPublicVisitSlotsResponse(
      await this.slotsUseCase.execute(params.id, {
        from: query.from ?? null,
        to: query.to ?? null,
      }),
    );
  }
}
