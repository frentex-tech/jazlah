import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { GetWalletUseCase } from '../../application/get-wallet.use-case';
import { ListWalletTransactionsUseCase } from '../../application/list-wallet-transactions.use-case';
import { WalletResponseDto } from '../dto/wallet-response.dto';
import { WalletTransactionPageResponseDto } from '../dto/wallet-transaction-page-response.dto';
import { toWalletTransactionResponse } from '../to-wallet-transaction-response';

/** The customer's wallet (WAL-API-1), behind the `wallet` feature flag. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('wallet')
@Controller('customer')
export class CustomerWalletController {
  constructor(
    private readonly getWalletUseCase: GetWalletUseCase,
    private readonly listWalletTransactionsUseCase: ListWalletTransactionsUseCase,
  ) {}

  @Get('wallet')
  @ApiTags(API_TAGS.customerWallet.name)
  @ApiOperation({
    operationId: 'customerGetWallet',
    summary: 'My wallet balance',
    description:
      'Customer app, wallet and the payment step. FEATURE_DISABLED while the wallet is switched off.',
  })
  @ApiOkResponse({
    type: WalletResponseDto,
    description: 'The balance.',
  })
  @ApiErrorResponses(
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getWallet(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WalletResponseDto> {
    const balance = await this.getWalletUseCase.execute(user.userId);
    return { balanceHalalas: balance.halalas };
  }

  @Get('wallet/transactions')
  @ApiTags(API_TAGS.customerWallet.name)
  @ApiOperation({
    operationId: 'customerListWalletTransactions',
    summary: 'My wallet history',
    description:
      'Customer app, wallet history: newest first. FEATURE_DISABLED while the wallet is switched off.',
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
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listWalletTransactions(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<WalletTransactionPageResponseDto> {
    const page = await this.listWalletTransactionsUseCase.execute(
      user.userId,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toWalletTransactionResponse),
      nextCursor: toNextCursor(page),
    };
  }
}
