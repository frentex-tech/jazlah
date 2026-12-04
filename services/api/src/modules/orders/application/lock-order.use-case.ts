import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import type { Order } from '../domain/order.type';

/** Composition boundary: caller must open a transaction; order is always locked before related records. */
@Injectable()
export class LockOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'lockForWrite'>,
  ) {}

  async execute(id: string, vendorId?: string): Promise<Order> {
    const order = await this.orders.lockForWrite(id, vendorId);
    if (order === null) throw new AppError(ErrorCode.NOT_FOUND);
    return order;
  }
}
