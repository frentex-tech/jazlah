import type { ProductCookingView } from '../application/product-cooking-view.type';
import type { ProductCookingResponseDto } from './dto/product-cooking-response.dto';

/** A product's cook options as admins read them. */
export function toProductCookingResponse(
  view: ProductCookingView,
): ProductCookingResponseDto {
  return {
    productId: view.productId,
    cookOptions: view.cookOptions.map((option) => ({
      dishId: option.dishId,
      name: option.name,
      servesPeople: option.servesPeople,
      extraPriceHalalas: option.extraPrice.halalas,
      isActive: option.isActive,
    })),
  };
}
