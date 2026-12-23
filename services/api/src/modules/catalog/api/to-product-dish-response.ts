import type { ProductDish } from '../domain/product-dish.type';
import type { ProductOrderType } from '../domain/product-order-type.type';
import type { ProductDishResponseDto } from './dto/product-dish-response.dto';

/** A product's order type and dish as every product answer carries them (KIT-API-1). */
export function toProductDishResponse(
  product: Readonly<{
    orderType: ProductOrderType;
    dishId: string | null;
    dish: ProductDish | null;
  }>,
): Readonly<{
  orderType: ProductOrderType;
  dishId: string | null;
  dish: ProductDishResponseDto | null;
}> {
  return {
    orderType: product.orderType,
    dishId: product.dishId,
    dish:
      product.dish === null
        ? null
        : { id: product.dish.id, name: product.dish.name },
  };
}
