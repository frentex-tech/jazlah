import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { GetCharitySacrificeUseCase } from '../../application/get-charity-sacrifice.use-case';
import { ListCharitySacrificesUseCase } from '../../application/list-charity-sacrifices.use-case';
import { CharitySacrificePageResponseDto } from '../dto/charity-sacrifice-page-response.dto';
import { CharitySacrificeResponseDto } from '../dto/charity-sacrifice-response.dto';
import { ListCharitySacrificesQueryDto } from '../dto/list-charity-sacrifices-query.dto';
import { toCharitySacrificeResponse } from '../to-charity-sacrifice-response';

/**
 * Sahm Al-Khair sacrifices as everyone sees them (CHR-API-1, FR-CHR-01). Public, behind the `charity` flag.
 */
@ApiTags(API_TAGS.publicCharity.name)
@RequireFeature('charity')
@Controller('public/charity/sacrifices')
export class PublicCharityController {
  constructor(
    private readonly listSacrificesUseCase: ListCharitySacrificesUseCase,
    private readonly getSacrificeUseCase: GetCharitySacrificeUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'publicListCharitySacrifices',
    summary: 'Charity sacrifices',
    description:
      'Customer app, «سهم الخير» and «اختيار السهم»: `status=open` is what can be bought now, with the shares left. Refused with FEATURE_DISABLED while the `charity` flag is off.',
  })
  @ApiOkResponse({
    type: CharitySacrificePageResponseDto,
    description: 'One page of sacrifices.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async listSacrifices(
    @Query() query: ListCharitySacrificesQueryDto,
  ): Promise<CharitySacrificePageResponseDto> {
    const view = await this.listSacrificesUseCase.execute(
      query.status ?? null,
      toPageRequest(query),
    );
    return {
      items: view.page.items.map((sacrifice) =>
        toCharitySacrificeResponse(sacrifice, view.maxSharesPerContribution),
      ),
      nextCursor: toNextCursor(view.page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'publicGetCharitySacrifice',
    summary: 'A charity sacrifice',
    description:
      'Customer app: one sacrifice with its shares left and, once executed, its proof. NOT_FOUND for an unknown id. Refused with FEATURE_DISABLED while the `charity` flag is off.',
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
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async getSacrifice(
    @Param() params: IdParamDto,
  ): Promise<CharitySacrificeResponseDto> {
    const view = await this.getSacrificeUseCase.execute(params.id);
    return toCharitySacrificeResponse(
      view.sacrifice,
      view.maxSharesPerContribution,
    );
  }
}
