import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { AdjustWalletUseCase } from '../../application/adjust-wallet.use-case';
import { GetWalletUseCase } from '../../application/get-wallet.use-case';
import { ListWalletTransactionsUseCase } from '../../application/list-wallet-transactions.use-case';
import { AdjustWalletDto } from '../dto/adjust-wallet.dto';
import { WalletResponseDto } from '../dto/wallet-response.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { WalletTransactionPageResponseDto } from '../dto/wallet-transaction-page-response.dto';
import { toWalletTransactionResponse } from '../to-wallet-transaction-response';

/** Customers’ wallets as admins see them (WAL-API-1), behind the `wallet` feature flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('wallet')
@Controller('admin')
@RequirePermission('customers')
export class AdminWalletController {
  constructor(
    private readonly getWalletUseCase: GetWalletUseCase,
    private readonly listWalletTransactionsUseCase: ListWalletTransactionsUseCase,
    private readonly adjustWalletUseCase: AdjustWalletUseCase,
  ) {}

  @Get('customers/:id/wallet')
  @ApiTags(API_TAGS.adminWallets.name)
  @ApiOperation({
    operationId: 'adminGetCustomerWallet',
    summary: 'A customer’s wallet balance',
    description:
      'Admin dashboard, customer screen. NOT_FOUND for an unknown customer, or an account with staff, vendor or kitchen access (an admin’s own included). FEATURE_DISABLED while the wallet is switched off.',
  })
  @ApiOkResponse({
    type: WalletResponseDto,
    description: 'The balance.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getCustomerWallet(
    @Param() params: IdParamDto,
  ): Promise<WalletResponseDto> {
    const balance = await this.getWalletUseCase.execute(params.id);
    return { balanceHalalas: balance.halalas };
  }

  @Post('customers/:id/wallet/adjustments')
  @ApiTags(API_TAGS.adminWallets.name)
  @ApiOperation({
    operationId: 'adminAdjustCustomerWallet',
    summary: 'Credit or debit a customer’s wallet',
    description:
      'Admin dashboard, customer screen (and staging demos). A retry with the same `Idempotency-Key` answers the first result and moves nothing. Recorded in the wallet ledger and the audit log with the reason. WALLET_INSUFFICIENT (`details.balanceHalalas`) for a debit beyond the balance; NOT_FOUND for an unknown customer, or an account with staff, vendor or kitchen access (an admin’s own included). FEATURE_DISABLED while the wallet is switched off.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID the app makes once per attempt and sends again on a retry of the same attempt: the same key and body answer the first success again, the same key with another body is IDEMPOTENCY_KEY_REUSED; a refusal is not kept, so the same key may be sent again after fixing it. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: WalletResponseDto,
    description: 'The balance after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.WALLET_INSUFFICIENT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async adjustCustomerWallet(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: AdjustWalletDto,
  ): Promise<WalletResponseDto> {
    const balance = await this.adjustWalletUseCase.execute(
      {
        customerId: params.id,
        type: body.type,
        amount: Money.of(body.amountHalalas),
        reason: body.reason,
      },
      user.userId,
      idempotencyKey,
    );
    return { balanceHalalas: balance.halalas };
  }

  @Get('customers/:id/wallet/transactions')
  @ApiTags(API_TAGS.adminWallets.name)
  @ApiOperation({
    operationId: 'adminListCustomerWalletTransactions',
    summary: 'A customer’s wallet history',
    description:
      'Admin dashboard, customer screen: newest first. NOT_FOUND for an unknown customer, or an account with staff, vendor or kitchen access (an admin’s own included). FEATURE_DISABLED while the wallet is switched off.',
  })
  @ApiOkResponse({
    type: WalletTransactionPageResponseDto,
    description: 'One page of movements.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listCustomerWalletTransactions(
    @Param() params: IdParamDto,
    @Query() query: PageQueryDto,
  ): Promise<WalletTransactionPageResponseDto> {
    const page = await this.listWalletTransactionsUseCase.execute(
      params.id,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toWalletTransactionResponse),
      nextCursor: toNextCursor(page),
    };
  }
}
