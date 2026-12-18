import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CharitySacrificePageResponseDto } from '../dto/charity-sacrifice-page-response.dto';
import { CharitySacrificeResponseDto } from '../dto/charity-sacrifice-response.dto';
import { ListCharitySacrificesQueryDto } from '../dto/list-charity-sacrifices-query.dto';

/**
 * Sahm Al-Khair sacrifices as everyone sees them (CHR-API-1, FR-CHR-01). Public. Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiTags(API_TAGS.publicCharity.name)
@RequireFeature('charity')
@Controller('public/charity/sacrifices')
export class PublicCharityController {
  @Get()
  @ApiOperation({
    operationId: 'publicListCharitySacrifices',
    summary: 'Charity sacrifices',
    description:
      'Customer app, «سهم الخير» and «اختيار السهم»: `status=open` is what can be bought now, with the shares left. Refused with FEATURE_DISABLED while the `charity` flag is off. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharitySacrificePageResponseDto,
    description: 'One page of sacrifices.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  listSacrifices(
    @Query() query: ListCharitySacrificesQueryDto,
  ): Promise<CharitySacrificePageResponseDto> {
    return notImplemented('CHR-API-1', query);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'publicGetCharitySacrifice',
    summary: 'A charity sacrifice',
    description:
      'Customer app: one sacrifice with its shares left and, once executed, its proof. NOT_FOUND for an unknown id. Refused with FEATURE_DISABLED while the `charity` flag is off. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharitySacrificeResponseDto,
    description: 'The sacrifice.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.RATE_LIMITED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  getSacrifice(
    @Param() params: IdParamDto,
  ): Promise<CharitySacrificeResponseDto> {
    return notImplemented('CHR-API-1', params);
  }
}
