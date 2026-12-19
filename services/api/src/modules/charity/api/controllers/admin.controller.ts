import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { CreateCharitySacrificeUseCase } from '../../application/create-charity-sacrifice.use-case';
import { ExecuteCharitySacrificeUseCase } from '../../application/execute-charity-sacrifice.use-case';
import { GetCharityReportUseCase } from '../../application/get-charity-report.use-case';
import { GetCharitySettingsUseCase } from '../../application/get-charity-settings.use-case';
import { ListCharitySacrificesUseCase } from '../../application/list-charity-sacrifices.use-case';
import { ListSacrificeContributionsUseCase } from '../../application/list-sacrifice-contributions.use-case';
import { UpdateCharitySettingsUseCase } from '../../application/update-charity-settings.use-case';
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
import { toAdminCharityContributionResponse } from '../to-admin-charity-contribution-response';
import { toCharitySacrificeResponse } from '../to-charity-sacrifice-response';

/**
 * Sahm Al-Khair as admins run it (CHR-API-1, FR-CHR-02, FR-CHR-03): batches, executing them with proof, contributions, the report and the settings. Usable while the `charity` flag is off, so batches can be prepared before launch.
 */
@ApiTags(API_TAGS.adminCharity.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin/charity')
@RequirePermission('charity')
export class AdminCharityController {
  constructor(
    private readonly listSacrificesUseCase: ListCharitySacrificesUseCase,
    private readonly createSacrificeUseCase: CreateCharitySacrificeUseCase,
    private readonly executeSacrificeUseCase: ExecuteCharitySacrificeUseCase,
    private readonly listContributionsUseCase: ListSacrificeContributionsUseCase,
    private readonly getReportUseCase: GetCharityReportUseCase,
    private readonly getSettingsUseCase: GetCharitySettingsUseCase,
    private readonly updateSettingsUseCase: UpdateCharitySettingsUseCase,
  ) {}

  @Get('sacrifices')
  @ApiOperation({
    operationId: 'adminListCharitySacrifices',
    summary: 'Sahm Al-Khair batches',
    description:
      'Admin dashboard, «دفعات سهم الخير»: newest first; `status=full` is the queue to execute.',
  })
  @ApiOkResponse({
    type: CharitySacrificePageResponseDto,
    description: 'One page of sacrifices.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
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

  @Post('sacrifices')
  @ApiOperation({
    operationId: 'adminCreateCharitySacrifice',
    summary: 'Open a batch',
    description:
      'Admin dashboard, «دفعات سهم الخير»: opens a sacrifice by hand (another may be open at the same time). Audited.',
  })
  @ApiCreatedResponse({
    type: CharitySacrificeResponseDto,
    description: 'The new sacrifice, `open`.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async createSacrifice(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateCharitySacrificeDto,
  ): Promise<CharitySacrificeResponseDto> {
    const view = await this.createSacrificeUseCase.execute(user.userId, {
      animal: body.animal,
      totalShares: body.totalShares,
      pricePerShare: Money.of(body.priceHalalasPerShare),
    });
    return toCharitySacrificeResponse(
      view.sacrifice,
      view.maxSharesPerContribution,
    );
  }

  @Post('sacrifices/:id/execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminExecuteCharitySacrifice',
    summary: 'Mark a batch executed, with proof',
    description:
      'Admin dashboard, «رفع توثيق الدفعة»: records the slaughter with its photos and videos and notifies every contributor (push and inbox, FR-CHR-02). Only a `full` sacrifice: CHARITY_SACRIFICE_NOT_FULL while still open, CHARITY_SACRIFICE_ALREADY_EXECUTED once executed. Audited. NOT_FOUND for an unknown id.',
  })
  @ApiOkResponse({
    type: CharitySacrificeResponseDto,
    description: 'The sacrifice, `executed`.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.CHARITY_SACRIFICE_NOT_FULL,
    ErrorCode.CHARITY_SACRIFICE_ALREADY_EXECUTED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async executeSacrifice(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: ExecuteCharitySacrificeDto,
  ): Promise<CharitySacrificeResponseDto> {
    const view = await this.executeSacrificeUseCase.execute(
      user.userId,
      params.id,
      {
        proofMediaIds: body.proofMediaIds,
        slaughteredAt: body.slaughteredAt ?? null,
        distributionArea: body.distributionArea ?? null,
        familiesServed: body.familiesServed ?? null,
      },
    );
    return toCharitySacrificeResponse(
      view.sacrifice,
      view.maxSharesPerContribution,
    );
  }

  @Get('sacrifices/:id/contributions')
  @ApiOperation({
    operationId: 'adminListCharitySacrificeContributions',
    summary: 'A batch’s contributions',
    description:
      'Admin dashboard, batch detail: who bought which shares, with their intentions, newest first. NOT_FOUND for an unknown id.',
  })
  @ApiOkResponse({
    type: AdminCharityContributionPageResponseDto,
    description: 'One page of contributions.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listSacrificeContributions(
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<AdminCharityContributionPageResponseDto> {
    const { page, names } = await this.listContributionsUseCase.execute(
      params.id,
      toPageRequest(query),
    );
    return {
      items: page.items.map((contribution) =>
        toAdminCharityContributionResponse(
          contribution,
          names.get(contribution.userId) ?? null,
        ),
      ),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('report')
  @ApiOperation({
    operationId: 'adminGetCharityReport',
    summary: 'Sahm Al-Khair report',
    description:
      'Admin dashboard, «دفعات سهم الخير» totals (FR-CHR-03): contributions and executions in a period.',
  })
  @ApiOkResponse({ type: CharityReportResponseDto, description: 'The totals.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getReport(
    @Query() query: CharityReportQueryDto,
  ): Promise<CharityReportResponseDto> {
    const { amount, ...counts } = await this.getReportUseCase.execute(
      query.from,
      query.to,
    );
    return { ...counts, amountHalalas: amount.halalas };
  }

  @Get('settings')
  @ApiOperation({
    operationId: 'adminGetCharitySettings',
    summary: 'Sahm Al-Khair rules',
    description: 'Admin dashboard, Sahm Al-Khair settings (FR-ADM-13).',
  })
  @ApiOkResponse({
    type: CharitySettingsResponseDto,
    description: 'The rules.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  getSettings(): Promise<CharitySettingsResponseDto> {
    return this.getSettingsUseCase.execute();
  }

  @Put('settings')
  @ApiOperation({
    operationId: 'adminUpdateCharitySettings',
    summary: 'Change the Sahm Al-Khair rules',
    description:
      'Admin dashboard, Sahm Al-Khair settings. Applies to the next batch; recorded in the audit log.',
  })
  @ApiOkResponse({
    type: CharitySettingsResponseDto,
    description: 'The rules as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateCharitySettingsDto,
  ): Promise<CharitySettingsResponseDto> {
    return this.updateSettingsUseCase.execute(user.userId, {
      autoOpenNext: body.autoOpenNext,
      nextAnimal: body.nextAnimal,
      nextTotalShares: body.nextTotalShares,
      nextPriceHalalasPerShare: body.nextPriceHalalasPerShare,
      maxSharesPerContribution: body.maxSharesPerContribution,
    });
  }
}
