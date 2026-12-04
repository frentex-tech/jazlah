import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { VendorDirectory } from '@modules/vendors';
import type { Order } from '../domain/order.type';
import type { OrderOperationsActor } from '../domain/order-operations-actor.type';
import { LockOrderUseCase } from './lock-order.use-case';

/** Caller opens the transaction; rechecks token-derived scope while locking the order. */
@Injectable()
export class ScopeOrderOperationUseCase {
  constructor(
    @Inject(LockOrderUseCase)
    private readonly orders: Pick<LockOrderUseCase, 'execute'>,
    @Inject(VendorDirectory)
    private readonly vendors: Pick<VendorDirectory, 'platformVendorId'>,
  ) {}
  async execute(id: string, actor: OrderOperationsActor): Promise<Order> {
    const vendorId =
      actor.type === 'vendor'
        ? actor.vendorId
        : await this.vendors.platformVendorId();
    if (vendorId === null) throw new AppError(ErrorCode.NOT_FOUND);
    return this.orders.execute(id, vendorId);
  }
}
