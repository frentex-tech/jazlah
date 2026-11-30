import { Injectable } from '@nestjs/common';
import { FindCustomerOrderUseCase } from '@modules/orders';
import type { StoryOrders } from '../domain/ports/story-orders.port';
import type { StoryOrder } from '../domain/story-order.type';

/** The stories module's view of orders, through the orders module's FindCustomerOrderUseCase. */
@Injectable()
export class OrdersStoryOrders implements StoryOrders {
  constructor(private readonly findOrder: FindCustomerOrderUseCase) {}

  async findOfCustomer(userId: string, orderId: string): Promise<StoryOrder> {
    const order = await this.findOrder.execute(userId, orderId);
    return {
      id: order.id,
      number: order.number,
      vendorId: order.vendorId,
      status: order.status,
      customerName: order.customer.name,
    };
  }
}
