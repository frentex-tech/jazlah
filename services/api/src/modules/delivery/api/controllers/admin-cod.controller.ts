import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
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
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { ReadCodOutstandingUseCase } from '../../application/read-cod-outstanding.use-case';
import { CreateCodSettlementUseCase } from '../../application/create-cod-settlement.use-case';
import { SettleCodSettlementUseCase } from '../../application/settle-cod-settlement.use-case';
import { CreateCodSettlementDto } from '../dto/create-cod-settlement.dto';
import { CodSettlementResponseDto } from '../dto/cod-settlement-response.dto';
import { CodOutstandingResponseDto } from '../dto/cod-outstanding-response.dto';

@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminDelivery.name)
@ApiErrorResponses(
  ...ADMIN_AUTH_ERRORS,
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.CONFLICT,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@Controller('admin/cod')
@RequirePermission('finance')
export class AdminCodController {
  constructor(
    private readonly read: ReadCodOutstandingUseCase,
    private readonly create: CreateCodSettlementUseCase,
    private readonly settle: SettleCodSettlementUseCase,
  ) {}
  @Get('outstanding')
  @ApiOperation({
    operationId: 'adminGetCodOutstanding',
    summary: 'Outstanding courier cash',
    description:
      'Reconciliation report: delivered COD cash not yet settled, including pending batches. Rows and total are from one snapshot.',
  })
  @ApiOkResponse({
    description: 'The requested result.',
    type: CodOutstandingResponseDto,
  })
  get(): Promise<CodOutstandingResponseDto> {
    return this.read.execute();
  }
  @Post('settlements')
  @ApiOperation({
    operationId: 'adminCreateCodSettlement',
    summary: 'Create a COD settlement batch',
    description:
      'Select delivered COD shipments of one provider. Selection is atomic; a shipment can belong to only one batch. No client total is trusted.',
  })
  @ApiCreatedResponse({
    description: 'The created settlement.',
    type: CodSettlementResponseDto,
  })
  createSettlement(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateCodSettlementDto,
  ): Promise<CodSettlementResponseDto> {
    return this.create.execute(body, user.userId);
  }
  @Post('settlements/:id/settle')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminSettleCodSettlement',
    summary: 'Confirm received courier cash',
    description:
      'Marks the batch settled, audited and idempotent. Cash collection ledger rows and amounts remain unchanged.',
  })
  @ApiOkResponse({
    description: 'The requested result.',
    type: CodSettlementResponseDto,
  })
  settleBatch(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<CodSettlementResponseDto> {
    return this.settle.execute(params.id, user.userId);
  }
}
