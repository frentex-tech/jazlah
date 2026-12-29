/** A schedule order's status change the animal follows (animals.md §2.1), as the order-events job carries it. */
export type AnimalOrderChange = Readonly<{
  orderId: string;
  to: 'preparing' | 'delivered' | 'collected' | 'cancelled' | 'returned';
}>;
