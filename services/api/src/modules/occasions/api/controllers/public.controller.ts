import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { ListOccasionTypesUseCase } from '../../application/list-occasion-types.use-case';
import { OccasionTypesResponseDto } from '../dto/occasion-types-response.dto';
import { toOccasionTypeResponse } from '../to-occasion-type-response';

/** The occasion types, for anyone (OCC-API-1, contract §5.1). Public, behind the `occasions` flag. */
@ApiTags(API_TAGS.publicOccasions.name)
@RequireFeature('occasions')
@Controller('public/occasions')
export class PublicOccasionsController {
  constructor(private readonly listTypes: ListOccasionTypesUseCase) {}

  @Get('types')
  @ApiOperation({
    operationId: 'publicListOccasionTypes',
    summary: 'Occasion types',
    description:
      'Customer app, «ذبائح المناسبات» → «نوع المناسبة»: every type in display order, guests included. An empty list is valid: show «لا توجد مناسبات متاحة». Refused with FEATURE_DISABLED while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionTypesResponseDto,
    description: 'The types.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async listOccasionTypes(): Promise<OccasionTypesResponseDto> {
    const types = await this.listTypes.execute();
    return { items: types.map(toOccasionTypeResponse) };
  }
}
