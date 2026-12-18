import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdminCharityContributionPageResponseDto } from '../dto/admin-charity-contribution-page-response.dto';
import { CharityReportQueryDto } from '../dto/charity-report-query.dto';
import { CharityReportResponseDto } from '../dto/charity-report-response.dto';
import { CharitySacrificePageResponseDto } from '../dto/charity-sacrifice-page-response.dto';
import { CharitySacrificeResponseDto } from '../dto/charity-sacrifice-response.dto';
import { CharitySettingsResponseDto } from '../dto/charity-settings-response.dto';
import { CreateCharitySacrificeDto } from '../dto/create-charity-sacrifice.dto';
import { ExecuteCharitySacrificeDto } from '../dto/execute-charity-sacrifice.dto';
import { ListCharitySacrificesQueryDto } from '../dto/list-charity-sacrifices-query.dto';
import { UpdateCharitySettingsDto } from '../dto/update-charity-settings.dto';

/**
 * Sahm Al-Khair as admins run it (CHR-API-1, FR-CHR-02, FR-CHR-03): batches, executing them with proof, contributions, the report and the settings. Usable while the `charity` flag is off, so batches can be prepared before launch. Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiTags(API_TAGS.adminCharity.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin/charity')
export class AdminCharityController {
  @Get('sacrifices')
  @ApiOperation({
    operationId: 'adminListCharitySacrifices',
    summary: 'Sahm Al-Khair batches',
    description:
      'Admin dashboard, «دفعات سهم الخير»: newest first; `status=full` is the queue to execute. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharitySacrificePageResponseDto,
    description: 'One page of sacrifices.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listSacrifices(
    @Query() query: ListCharitySacrificesQueryDto,
  ): Promise<CharitySacrificePageResponseDto> {
    return notImplemented('CHR-API-1', query);
  }

  @Post('sacrifices')
  @ApiOperation({
    operationId: 'adminCreateCharitySacrifice',
    summary: 'Open a batch',
    description:
      'Admin dashboard, «دفعات سهم الخير»: opens a sacrifice by hand (another may be open at the same time). Audited. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiCreatedResponse({
    type: CharitySacrificeResponseDto,
    description: 'The new sacrifice, `open`.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  createSacrifice(
    @Body() body: CreateCharitySacrificeDto,
  ): Promise<CharitySacrificeResponseDto> {
    return notImplemented('CHR-API-1', body);
  }

  @Post('sacrifices/:id/execute')
  @ApiOperation({
    operationId: 'adminExecuteCharitySacrifice',
    summary: 'Mark a batch executed, with proof',
    description:
      'Admin dashboard, «رفع توثيق الدفعة»: records the slaughter with its photos and videos and notifies every contributor (push and inbox, FR-CHR-02). Only a `full` sacrifice: CHARITY_SACRIFICE_NOT_FULL otherwise. Audited. NOT_FOUND for an unknown id. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharitySacrificeResponseDto,
    description: 'The sacrifice, `executed`.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CHARITY_SACRIFICE_NOT_FULL,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  executeSacrifice(
    @Param() params: IdParamDto,
    @Body() body: ExecuteCharitySacrificeDto,
  ): Promise<CharitySacrificeResponseDto> {
    return notImplemented('CHR-API-1', params, body);
  }

  @Get('sacrifices/:id/contributions')
  @ApiOperation({
    operationId: 'adminListCharitySacrificeContributions',
    summary: 'A batch’s contributions',
    description:
      'Admin dashboard, batch detail: who bought which shares, with their intentions, newest first. NOT_FOUND for an unknown id. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminCharityContributionPageResponseDto,
    description: 'One page of contributions.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listSacrificeContributions(
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<AdminCharityContributionPageResponseDto> {
    return notImplemented('CHR-API-1', params, query);
  }

  @Get('report')
  @ApiOperation({
    operationId: 'adminGetCharityReport',
    summary: 'Sahm Al-Khair report',
    description:
      'Admin dashboard, «دفعات سهم الخير» totals (FR-CHR-03): contributions and executions in a period. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: CharityReportResponseDto, description: 'The totals.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getReport(
    @Query() query: CharityReportQueryDto,
  ): Promise<CharityReportResponseDto> {
    return notImplemented('CHR-API-1', query);
  }

  @Get('settings')
  @ApiOperation({
    operationId: 'adminGetCharitySettings',
    summary: 'Sahm Al-Khair rules',
    description:
      'Admin dashboard, Sahm Al-Khair settings (FR-ADM-13). Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharitySettingsResponseDto,
    description: 'The rules.',
  })
  @ApiErrorResponses(
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getSettings(): Promise<CharitySettingsResponseDto> {
    return notImplemented('CHR-API-1');
  }

  @Put('settings')
  @ApiOperation({
    operationId: 'adminUpdateCharitySettings',
    summary: 'Change the Sahm Al-Khair rules',
    description:
      'Admin dashboard, Sahm Al-Khair settings. Applies to the next batch; recorded in the audit log. Until CHR-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: CharitySettingsResponseDto,
    description: 'The rules as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateSettings(
    @Body() body: UpdateCharitySettingsDto,
  ): Promise<CharitySettingsResponseDto> {
    return notImplemented('CHR-API-1', body);
  }
}
