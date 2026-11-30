import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { StoryOrders } from '../ports/story-orders.port';
import type { StoryOrder } from '../story-order.type';

/** StoryOrders in memory (unit tests only): `orders` by the customer who placed them. */
export class InMemoryStoryOrders implements StoryOrders {
  orders: ReadonlyArray<StoryOrder & { userId: string }> = [];

  findOfCustomer(userId: string, orderId: string): Promise<StoryOrder> {
    const order = this.orders.find(
      (candidate) => candidate.id === orderId && candidate.userId === userId,
    );
    return order === undefined
      ? Promise.reject(new AppError(ErrorCode.NOT_FOUND))
      : Promise.resolve(order);
  }
}
